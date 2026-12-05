import { createContext, useCallback, useContext, useEffect, useRef, useState, type PropsWithChildren } from 'react';
import { AppState, Platform } from 'react-native';
import { hasSupabaseSetting } from '@/lib/supabase/client';
import {
  clearStudentSession, createStudentProfile, enterExistingProfile, normalizePhone, setStudentGrade, type StudentProfile,
} from '@/storage/student-session';
import type { GradeLevel } from '@/types/education';
import { studentAuth } from './student-auth-client';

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
};

const Context = createContext<StudentSession | null>(null);
const signedOut: SessionState = { status: 'ready', profile: null, verifiedPhone: null };

export function StudentSessionProvider({ children }: PropsWithChildren) {
  const [state, setState] = useState<SessionState>({ ...signedOut, status: 'loading' });
  const revision = useRef(0);
  const loadSession = useCallback(() => {
    const currentRevision = ++revision.current;
    async function load() {
      if (!hasSupabaseSetting) return signedOut;
      const { data, error } = await studentAuth().getSession();
      if (error) throw error;
      const user = data.session?.user;
      const verifiedPhone = user?.phone_confirmed_at && user.phone ? normalizePhone(user.phone) : null;
      if (!verifiedPhone) return signedOut;
      const profile = await enterExistingProfile(verifiedPhone);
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
    const profile = await createStudentProfile(verifiedPhone, name, grade);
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

  return <Context.Provider value={{ ...state, restore, requestCode, confirmPhone, register, changeGrade, signOut }}>{children}</Context.Provider>;
}

export function useStudentSession() {
  const session = useContext(Context);
  if (!session) throw new Error('StudentSessionProvider is missing');
  return session;
}
