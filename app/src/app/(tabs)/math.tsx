import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { useStudentSession } from '@/features/auth/student-session-provider';
import { MathScreen } from '@/features/daily-math/math-screen';

export default function MathTab() {
  const { profile } = useStudentSession();
  const [opened, setOpened] = useState(false);
  useFocusEffect(useCallback(() => setOpened(true), []));
  return opened && profile ? <MathScreen key={profile.id} profileId={profile.id} /> : null;
}
