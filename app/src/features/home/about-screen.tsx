import { ScreenContainer } from '@/components/layout/screen-container';
import { AppText, IconTile, Panel } from '@/components/ui/primitives';
import { TeacherIntroduction } from '@/components/ui/teacher-introduction';
import { academy } from '@/constants/academy';
import { ta } from '@/constants/tamil';
import { colors } from '@/constants/theme';

export function AboutScreen() {
  return <ScreenContainer title={ta.about} tab>
    <Panel>
      <IconTile name="heart-outline" tone="rose" />
      <AppText variant="title" accessibilityRole="header">{academy.name}</AppText>
      <AppText color={colors.muted}>{ta.aboutIntro}</AppText>
      <AppText color={colors.muted}>{ta.aboutFree}</AppText>
      <AppText color={colors.muted}>{ta.offlineAccess}</AppText>
    </Panel>
    <TeacherIntroduction />
    {academy.contact && <Panel><AppText variant="heading">{ta.contact}</AppText><AppText>{academy.contact}</AppText></Panel>}
    {academy.privacy && <Panel><AppText variant="heading">{ta.privacy}</AppText><AppText>{academy.privacy}</AppText></Panel>}
    <AppText variant="small" color={colors.muted}>{ta.version} {academy.version}</AppText>
  </ScreenContainer>;
}
