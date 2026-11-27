import { useStudentSession } from '@/features/auth/student-session-provider';
import { attemptsForProfile } from '@/storage/local-attempts';

export function useProfileAttempts() {
  const { profile } = useStudentSession();
  return profile ? attemptsForProfile(profile.id) : null;
}
