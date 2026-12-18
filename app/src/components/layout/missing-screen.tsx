import { useRouter } from 'expo-router';
import { ScreenContainer } from './screen-container';
import { EmptyState } from '@/components/ui/states';
import { ta } from '@/constants/tamil';

export function MissingScreen() {
  const router = useRouter();
  return <ScreenContainer centerContent>
    <EmptyState message={ta.notFound} detail={ta.missingHelp} icon="compass-outline" label={ta.backHome} action={() => router.replace('/')} />
  </ScreenContainer>;
}
