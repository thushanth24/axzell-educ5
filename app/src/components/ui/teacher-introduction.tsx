import { Image, StyleSheet, View } from 'react-native';
import { academy } from '@/constants/academy';
import { colors } from '@/constants/theme';
import { ta } from '@/constants/tamil';
import { AppText, IconTile, Panel, ui } from './primitives';

export function TeacherIntroduction() {
  if (!academy.teacher) return null;
  const { name, bio, photo } = academy.teacher;
  return <Panel>
    <AppText accessibilityRole="header" variant="heading">{ta.teacher}</AppText>
    <View style={ui.row}>
      {photo ? <Image source={{ uri: photo }} style={styles.photo} accessible={false} />
        : <IconTile name="school-outline" />}
      <AppText variant="label" style={ui.grow}>{name}</AppText>
    </View>
    <AppText color={colors.muted}>{bio}</AppText>
  </Panel>;
}

const styles = StyleSheet.create({
  photo: { width: 60, height: 60, borderRadius: 14 },
});
