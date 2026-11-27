import AsyncStorage from '@react-native-async-storage/async-storage';
import type { AttemptRepository } from '@/types/education';
import { createAttemptRepository } from './attempt-repository';

// The first local profile inherits the device's pre-login scholarship practice history.
const repositories = new Map<number, AttemptRepository>([[1, createAttemptRepository(AsyncStorage)]]);

export function attemptsForProfile(id: number) {
  const cached = repositories.get(id);
  if (cached) return cached;

  const prefix = `@axzell/student:${id}:`;
  const repository = createAttemptRepository({
    getItem: (key) => AsyncStorage.getItem(prefix + key),
    setItem: (key, value) => AsyncStorage.setItem(prefix + key, value),
    async getAllKeys() {
      return (await AsyncStorage.getAllKeys()).filter((key) => key.startsWith(prefix)).map((key) => key.slice(prefix.length));
    },
  });
  repositories.set(id, repository);
  return repository;
}
