import { createContext, useCallback, useContext, useEffect, useRef, useState, type PropsWithChildren } from 'react';
import { AppState, Platform } from 'react-native';
import { clearMathProfileData } from '@/features/daily-math/math-client';
import { hasSupabaseSetting } from '@/lib/supabase/client';
import { clearProfileAttempts } from '@/storage/local-attempts';
import {
  clearStudentSession, createStudentProfile, enterExistingProfile, markProfileDeleted, normalizePhone,
  readDeletedProfile, removeStudentProfile, setStudentGrade, type StudentProfile,
} from '@/storage/student-session';
import type { GradeLevel } from '@/types/education';
import { studentAuth, studentClient } from './student-auth-client';

type SessionState = {
  status: 'loading' | 'error' | 'ready';
  profile: StudentProfile | null;
  verifiedPhone: string | null;
};
type StudentSession = SessionState & {
  restore: () => void;
  requestCode: (phone: string) => Promise<void>;
  confirmPhone: (phone: string, code: string) => Promise<void>;
  register: (name: string, grade: GradeLevel) => Promise<void>;
  changeGrade: (grade: GradeLevel) => Promise<void>;
  signOut: () => Promise<void>;
  deleteAccount: () => Promise<void>;
};

const Context = createContext<StudentSession | null>(null);
const signedOut: SessionState = { status: 'ready', profile: null, verifiedPhone: null };

async function clearDeletedProfile(profile: { id: number; userId: string }) {
  await clearProfileAttempts(profile.id);
  await clearMathProfileData(profile.id, profile.userId);
}

export function StudentSessionProvider({ children }: PropsWithChildren) {
  const [state, setState] = useState<SessionState>({ ...signedOut, status: 'loading' });
  const revision = useRef(0);
  const loadSession = useCallback(() => {
    const currentRevision = ++revision.current;
    async function load() {
      const deletedProfile = await readDeletedProfile();
      if (deletedProfile) await clearDeletedProfile(deletedProfile);
      if (!hasSupabaseSetting) {
        if (deletedProfile) await removeStudentProfile(deletedProfile.id);
        return signedOut;
      }
      const auth = studentAuth();
      const { data, error } = await auth.getSession();
      if (error) throw error;
      const user = data.session?.user;
      if (deletedProfile) {
        const deletedActiveUser = user?.id === deletedProfile.userId;
        if (deletedActiveUser) {
          const { error: signOutError } = await auth.signOut({ scope: 'local' });
          if (signOutError) throw signOutError;
        }
        await removeStudentProfile(deletedProfile.id);
        if (deletedActiveUser) return signedOut;
      }
      const verifiedPhone = user?.phone_confirmed_at && user.phone ? normalizePhone(user.phone) : null;
      if (!user || !verifiedPhone) return signedOut;
      const profile = await enterExistingProfile(user.id, verifiedPhone);
      return { ...signedOut, verifiedPhone, profile };
    }
    return load().then((session) => {
      if (revision.current === currentRevision) setState(session);
    }).catch(() => {
      if (revision.current === currentRevision) setState({ ...signedOut, status: 'error' });
    });
  }, []);
  useEffect(() => {
    void loadSession();
    if (!hasSupabaseSetting) return;

    let auth;
    try {
      auth = studentAuth();
    } catch {
      return;
    }
    const { data: { subscription } } = auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT') {
        revision.current++;
        setState(signedOut);
      }
    });
    const appState = Platform.OS === 'web' ? undefined : AppState.addEventListener('change', (next) => {
      if (next === 'active') void auth.startAutoRefresh();
      else void auth.stopAutoRefresh();
    });
    return () => {
      subscription.unsubscribe();
      appState?.remove();
    };
  }, [loadSession]);

  function restore() {
    setState({ ...signedOut, status: 'loading' });
    void loadSession();
  }

  async function requestCode(phone: string) {
    const { error } = await studentAuth().signInWithOtp({ phone, options: { channel: 'sms' } });
    if (error) throw error;
  }

  async function confirmPhone(phone: string, code: string) {
    const { data, error } = await studentAuth().verifyOtp({ phone, token: code, type: 'sms' });
    if (error) throw error;
    if (!data.session) throw new Error('Supabase did not create a student session');
    await loadSession();
  }

  async function register(name: string, grade: GradeLevel) {
    const verifiedPhone = state.verifiedPhone;
    if (!verifiedPhone) throw new Error('Phone verification required');
    const { data, error } = await studentAuth().getSession();
    if (error) throw error;
    const user = data.session?.user;
    if (!user?.phone_confirmed_at || normalizePhone(user.phone ?? '') !== verifiedPhone) {
      throw new Error('The verified phone changed');
    }
    const { error: nameError } = await studentAuth().updateUser({ data: { student_name: name } });
    if (nameError) throw nameError;
    const profile = await createStudentProfile(user.id, verifiedPhone, name, grade);
    setState((current) => current.verifiedPhone === verifiedPhone ? { ...current, profile } : current);
  }

  async function changeGrade(grade: GradeLevel) {
    const id = state.profile?.id;
    if (!id) return;
    const profile = await setStudentGrade(id, grade);
    setState((current) => current.profile?.id === id ? { ...current, profile } : current);
  }

  async function signOut() {
    const { error } = await studentAuth().signOut({ scope: 'local' });
    if (error) throw error;
    await clearStudentSession();
  }

  async function deleteAccount() {
    const { profile, verifiedPhone } = state;
    if (!verifiedPhone) throw new Error('Student sign-in required');
    const { data, error: sessionError } = await studentAuth().getSession();
    if (sessionError) throw sessionError;
    const user = data.session?.user;
    if (!user?.phone_confirmed_at || normalizePhone(user.phone ?? '') !== verifiedPhone ||
      (profile && profile.userId !== user.id)) {
      throw new Error('The active student changed');
    }

    const { error } = await studentClient().rpc('delete_my_student_account', { expected_user_id: user.id });
    if (error) throw error;

    if (!profile) return signOut();
    const deletedProfile = { id: profile.id, userId: user.id };
    await markProfileDeleted(deletedProfile);
    await clearDeletedProfile(deletedProfile);
    await signOut();
    await removeStudentProfile(deletedProfile.id);
  }

  return <Context.Provider value={{ ...state, restore, requestCode, confirmPhone, register, changeGrade, signOut, deleteAccount }}>{children}</Context.Provider>;
}

export function useStudentSession() {
  const session = useContext(Context);
  if (!session) throw new Error('StudentSessionProvider is missing');
  return session;
}
