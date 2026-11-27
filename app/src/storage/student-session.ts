import AsyncStorage from '@react-native-async-storage/async-storage';
import type { GradeLevel } from '@/types/education';

export type StudentProfile = { id: number; phone: string; name: string; grade: GradeLevel };
type StoredSession = { profiles: StudentProfile[]; activeId: number | null };

const key = '@axzell/local-student-session-v1';
let pending = Promise.resolve();

export function normalizePhone(input: string) {
  const value = input.trim().replace(/[\s().-]/g, '');
  if (/^0[1-9]\d{8}$/.test(value)) return `+94${value.slice(1)}`;
  if (/^94[1-9]\d{8}$/.test(value)) return `+${value}`;
  return /^\+[1-9]\d{6,14}$/.test(value) ? value : null;
}

async function read(): Promise<StoredSession> {
  const value = await AsyncStorage.getItem(key);
  return value ? JSON.parse(value) : { profiles: [], activeId: null };
}

function update<T>(change: (state: StoredSession) => T) {
  const operation = pending.then(async () => {
    const state = await read();
    const result = change(state);
    await AsyncStorage.setItem(key, JSON.stringify(state));
    return result;
  });
  pending = operation.then(() => {}, () => {});
  return operation;
}

export async function readStudentSession() {
  const state = await read();
  return state.profiles.find(({ id }) => id === state.activeId) ?? null;
}

export function enterExistingProfile(phone: string) {
  return update((state) => {
    const profile = state.profiles.find((student) => student.phone === phone);
    if (profile) state.activeId = profile.id;
    return profile ?? null;
  });
}

export function createStudentProfile(phone: string, name: string, grade: GradeLevel) {
  return update((state) => {
    const existing = state.profiles.find((student) => student.phone === phone);
    const profile = existing ?? { id: state.profiles.length + 1, phone, name, grade };
    if (!existing) state.profiles.push(profile);
    state.activeId = profile.id;
    return profile;
  });
}

export function setStudentGrade(id: number, grade: GradeLevel) {
  return update((state) => {
    const index = state.profiles.findIndex((profile) => profile.id === id);
    if (state.activeId !== id || index < 0) throw new Error('The active profile changed');
    const profile = { ...state.profiles[index], grade };
    state.profiles[index] = profile;
    return profile;
  });
}

export function clearStudentSession() {
  return update((state) => { state.activeId = null; });
}

