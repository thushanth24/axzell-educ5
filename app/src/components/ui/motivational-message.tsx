import { StyleSheet, View } from 'react-native';
import { ta } from '@/constants/tamil';
import { colors, radius, space } from '@/constants/theme';
import { colomboDate, dayOfWeek } from '@/utils/date';
import { AppText, Icon, ui } from './primitives';

export function MotivationalMessage({ date = colomboDate() }: { date?: string }) {
  return (
    <View style={[ui.row, styles.message]}>
      <Icon name="sparkles-outline" size={18} color={colors.primaryDark} />
      <AppText color={colors.primaryDark} variant="small" style={ui.grow}>
        {ta.dailyMessages[dayOfWeek(date)]}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  message: {
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
    borderRadius: radius.control,
    backgroundColor: colors.sage,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.greenLine,
  },
});
