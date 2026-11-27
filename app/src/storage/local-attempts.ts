import AsyncStorage from '@react-native-async-storage/async-storage';
import { createAttemptRepository } from './attempt-repository';

export const attempts = createAttemptRepository(AsyncStorage);
