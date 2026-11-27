import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { MathScreen } from '@/features/daily-math/math-screen';

export default function MathTab() {
  const [opened, setOpened] = useState(false);
  useFocusEffect(useCallback(() => setOpened(true), []));
  return opened ? <MathScreen /> : null;
}
