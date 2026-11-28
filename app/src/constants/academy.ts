import Constants from 'expo-constants';
import { ta } from './tamil';

type AcademyConfig = {
  name?: string;
  logo?: string;
  teacherName?: string;
  teacherBio?: string;
  teacherPhoto?: string;
  contact?: string;
  privacy?: string;
};

const config = (Constants.expoConfig?.extra?.academy ?? {}) as AcademyConfig;
const value = (entry: string | undefined) => typeof entry === 'string' ? entry.trim() || undefined : undefined;
const photo = (entry: string | undefined) => entry && /^https:\/\/[^\s]+$/.test(entry) ? entry : undefined;
const teacherName = value(config.teacherName);
const teacherBio = value(config.teacherBio);
export const academy = {
  name: (value(config.name) ?? ta.brand).replace(/\baxzell\s+education\b/gi, ta.brand),
  logo: photo(config.logo),
  teacher: teacherName && teacherBio ? { name: teacherName, bio: teacherBio, photo: photo(config.teacherPhoto) } : null,
  contact: value(config.contact),
  privacy: value(config.privacy),
  version: Constants.expoConfig?.version ?? '1.0.0',
};
