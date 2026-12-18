import { useStudentSession } from '@/features/auth/student-session-provider';
import { ClassRecordingsScreen } from '@/features/class-recordings/class-recordings-screen';

export default function RecordingsRoute() {
  const { profile } = useStudentSession();
  if (!profile) return null;
  return <ClassRecordingsScreen key={`${profile.id}:${profile.grade}`} grade={profile.grade} />;
}
