import AsyncStorage from '@react-native-async-storage/async-storage';
import type { GradeLevel } from '@/types/education';

export type StudentProfile = {
  id: number; userId?: string; phone: string; name: string; grade: GradeLevel; sharedGradeSaved?: boolean;
};
type DeletedProfile = { id: number; userId: string };
type StoredSession = {
  profiles: StudentProfile[]; activeId: number | null; nextId?: number; deletedProfile?: DeletedProfile;
};

const key = '@axzell/local-student-session-v1';
let pending = Promise.resolve();

export function normalizePhone(input: string) {
  const value = input.trim().replace(/[\s().-]/g, '');
  if (/^07\d{8}$/.test(value)) return `+94${value.slice(1)}`;
  const digits = value.replace(/^\+/, '');
  return /^947\d{8}$/.test(digits) ? `+${digits}` : null;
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

export function enterExistingProfile(userId: string, phone: string) {
  return update((state) => {
    const index = state.profiles.findIndex((student) => student.userId === userId ||
      (!student.userId && student.phone === phone));
    if (index < 0) return null;
    const profile = { ...state.profiles[index], userId, phone };
    state.profiles[index] = profile;
    state.activeId = profile.id;
    return profile;
  });
}

export function createStudentProfile(userId: string, phone: string, name: string, grade: GradeLevel) {
  return update((state) => {
    const index = state.profiles.findIndex((student) => student.userId === userId);
    const existing = state.profiles[index];
    const id = existing?.id ?? state.nextId ?? Math.max(0, ...state.profiles.map((student) => student.id)) + 1;
    const profile = { id, userId, phone, name, grade: existing?.grade ?? grade, sharedGradeSaved: true };
    if (existing) {
      state.profiles[index] = profile;
    } else {
      state.profiles.push(profile);
      state.nextId = id + 1;
    }
    state.activeId = profile.id;
    return profile;
  });
}

export function markStudentGradeShared(userId: string) {
  return update((state) => {
    const profile = state.profiles.find((student) => student.userId === userId);
    if (profile) profile.sharedGradeSaved = true;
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

export function removeStudentProfile(id: number) {
  return update((state) => {
    state.nextId ??= Math.max(0, ...state.profiles.map((student) => student.id)) + 1;
    state.profiles = state.profiles.filter((student) => student.id !== id);
    if (state.activeId === id) state.activeId = null;
    if (state.deletedProfile?.id === id) delete state.deletedProfile;
  });
}

export function markProfileDeleted(profile: DeletedProfile) {
  return update((state) => { state.deletedProfile = profile; });
}

export async function readDeletedProfile() {
  await pending;
  return (await read()).deletedProfile;
}

