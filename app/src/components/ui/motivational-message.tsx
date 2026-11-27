import { StyleSheet, View } from 'react-native';
import { colors, radius } from '@/constants/theme';
import { ta } from '@/constants/tamil';
import { colomboDate, dayOfWeek } from '@/utils/date';
import { AppText, Icon, ui } from './primitives';

export function MotivationalMessage({ date = colomboDate() }: { date?: string }) {
  return <View style={[ui.row, styles.message]}>
    <Icon name="sparkles-outline" size={20} />
    <AppText color={colors.primaryDark} variant="small" style={ui.grow}>{ta.dailyMessages[dayOfWeek(date)]}</AppText>
  </View>;
}

const styles = StyleSheet.create({
  message: { padding: 11, borderRadius: radius.control, backgroundColor: colors.purple },
});
