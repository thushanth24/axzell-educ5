import { useRouter } from 'expo-router';
import { ScreenContainer } from './screen-container';
import { EmptyState } from '@/components/ui/states';
import { ta } from '@/constants/tamil';

export function MissingScreen() {
  const router = useRouter();
  return <ScreenContainer>
    <EmptyState message={ta.notFound} icon="compass-outline" label={ta.backHome} action={() => router.replace('/')} />
  </ScreenContainer>;
}
