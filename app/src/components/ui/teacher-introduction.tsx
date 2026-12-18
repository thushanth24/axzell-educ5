import { Image, StyleSheet, View } from 'react-native';
import { academy } from '@/constants/academy';
import { ta } from '@/constants/tamil';
import { colors, radius, size } from '@/constants/theme';
import { AppText, IconTile, Panel, ui } from './primitives';

export function TeacherIntroduction() {
  if (!academy.teacher) return null;
  const { name, bio, photo } = academy.teacher;
  return (
    <Panel>
      <AppText accessibilityRole="header" variant="label" color={colors.primary}>
        {ta.teacher}
      </AppText>
      <View style={ui.row}>
        {photo ? <Image source={{ uri: photo }} style={styles.photo} accessible={false} /> : <IconTile name="school-outline" compact />}
        <AppText variant="label" color={colors.textStrong} style={ui.grow}>
          {name}
        </AppText>
      </View>
      <AppText variant="small" color={colors.muted}>
        {bio}
      </AppText>
    </Panel>
  );
}

const styles = StyleSheet.create({
  photo: { width: size.touch, height: size.touch, borderRadius: radius.icon },
});
