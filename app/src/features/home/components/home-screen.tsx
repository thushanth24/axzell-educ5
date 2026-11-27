import { Image, StyleSheet, useWindowDimensions, View } from 'react-native';
import { BrandSurface } from '@/components/layout/brand-surface';
import { ScreenContainer } from '@/components/layout/screen-container';
import { AppText, Icon, ui } from '@/components/ui/primitives';
import { TeacherIntroduction } from '@/components/ui/teacher-introduction';
import { ta } from '@/constants/tamil';
import { colors, radius } from '@/constants/theme';
import { MathEntryCard } from '@/features/daily-math/math-entry-card';
import { GradeSelection } from '@/features/grades/grade-selection';

const studyRoom: number = require('../../../../assets/images/axzell-study-room.webp');

export function HomeScreen() {
  const { width, fontScale } = useWindowDimensions();
  const showPhoto = width / fontScale >= 360;

  return (
    <ScreenContainer tab subtitle={ta.tagline}>
      <BrandSurface style={styles.welcome}>
        <View style={styles.heroRow}>
          <View style={[ui.grow, styles.heroCopy]}>
            <View style={styles.kicker}>
              <Icon name="school-outline" color={colors.goldLight} size={17} />
              <AppText variant="small" color={colors.goldLight} style={styles.kickerText}>{ta.heroLabel}</AppText>
            </View>
            <AppText accessibilityRole="header" variant="hero" color={colors.white} style={styles.headline}>
              {ta.heroLead}{'\n'}<AppText variant="hero" color={colors.goldLight} style={styles.headline}>{ta.heroEnd}</AppText>
            </AppText>
          </View>
          {showPhoto && (
            <View style={styles.photoFrame}>
              <Image source={studyRoom} accessible accessibilityLabel={ta.illustration} resizeMode="cover" style={styles.photo} />
            </View>
          )}
        </View>
        <AppText variant="small" color={colors.onForest} style={styles.offer}>{ta.offerLine}</AppText>
      </BrandSurface>

      <GradeSelection />
      <MathEntryCard />
      <TeacherIntroduction />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  welcome: { padding: 18, gap: 13 },
  heroRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  heroCopy: { gap: 12 },
  kicker: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  kickerText: { flexShrink: 1 },
  headline: { fontSize: 25, lineHeight: 35 },
  photoFrame: {
    width: '35%', maxWidth: 164, aspectRatio: 0.83, borderRadius: radius.card,
    borderWidth: 1, borderColor: colors.goldLight, overflow: 'hidden', backgroundColor: colors.forestLight,
  },
  photo: { width: '100%', height: '100%' },
  offer: { paddingTop: 10, borderTopColor: colors.forestLine, borderTopWidth: StyleSheet.hairlineWidth },
});
