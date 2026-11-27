import { createContext, useCallback, useContext, useEffect, useState, type PropsWithChildren } from 'react';
import {
  clearStudentSession, createStudentProfile, enterExistingProfile,
  readStudentSession, setStudentGrade, type StudentProfile,
} from '@/storage/student-session';
import type { GradeLevel } from '@/types/education';

type SessionState = { status: 'loading' | 'error' | 'ready'; profile: StudentProfile | null };
type StudentSession = SessionState & {
  restore: () => void;
  confirmPhone: (phone: string) => Promise<boolean>;
  register: (phone: string, name: string, grade: GradeLevel) => Promise<void>;
  changeGrade: (grade: GradeLevel) => Promise<void>;
  signOut: () => Promise<void>;
};

const Context = createContext<StudentSession | null>(null);

export function StudentSessionProvider({ children }: PropsWithChildren) {
  const [state, setState] = useState<SessionState>({ status: 'loading', profile: null });
  const load = useCallback(() => {
    void readStudentSession().then((profile) => setState({ status: 'ready', profile }))
      .catch(() => setState({ status: 'error', profile: null }));
  }, []);
  useEffect(load, [load]);

  function restore() {
    setState({ status: 'loading', profile: null });
    load();
  }

  async function confirmPhone(phone: string) {
    const profile = await enterExistingProfile(phone);
    if (profile) setState({ status: 'ready', profile });
    return Boolean(profile);
  }

  async function register(phone: string, name: string, grade: GradeLevel) {
    setState({ status: 'ready', profile: await createStudentProfile(phone, name, grade) });
  }

  async function changeGrade(grade: GradeLevel) {
    const id = state.profile?.id;
    if (!id) return;
    const profile = await setStudentGrade(id, grade);
    setState((current) => current.profile?.id === id ? { ...current, profile } : current);
  }

  async function signOut() {
    await clearStudentSession();
    setState({ status: 'ready', profile: null });
  }

  return <Context.Provider value={{ ...state, restore, confirmPhone, register, changeGrade, signOut }}>{children}</Context.Provider>;
}

export function useStudentSession() {
  const session = useContext(Context);
  if (!session) throw new Error('StudentSessionProvider is missing');
  return session;
}
