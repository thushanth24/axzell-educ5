import AsyncStorage from '@react-native-async-storage/async-storage';
import type { AttemptRepository } from '@/types/education';
import { attemptKeyPrefix, createAttemptRepository } from './attempt-repository';

const repositories = new Map<number, { repository: AttemptRepository; clear: () => Promise<void> }>();
const profilePrefix = (id: number) => id === 1 ? '' : `@axzell/student:${id}:`;

export function attemptsForProfile(id: number) {
  const cached = repositories.get(id);
  if (cached) return cached.repository;

  // The first local profile inherits the device's pre-login scholarship practice history.
  const prefix = profilePrefix(id);
  const writes = new Set<Promise<void>>();
  let deleting = false;
  const keys = async () => (await AsyncStorage.getAllKeys()).filter((key) => key.startsWith(prefix + attemptKeyPrefix));
  const repository = createAttemptRepository({
    getItem: (key) => AsyncStorage.getItem(prefix + key),
    async setItem(key, value) {
      if (deleting) throw new Error('Student profile is being deleted');
      const write = AsyncStorage.setItem(prefix + key, value);
      writes.add(write);
      try {
        await write;
      } finally {
        writes.delete(write);
      }
    },
    getAllKeys: async () => (await keys()).map((key) => key.slice(prefix.length)),
  });
  repositories.set(id, {
    repository,
    async clear() {
      deleting = true;
      await Promise.allSettled(writes);
      const savedKeys = await keys();
      if (savedKeys.length) await AsyncStorage.multiRemove(savedKeys);
    },
  });
  return repository;
}

export async function clearProfileAttempts(id: number) {
  attemptsForProfile(id);
  await repositories.get(id)?.clear();
  repositories.delete(id);
}
