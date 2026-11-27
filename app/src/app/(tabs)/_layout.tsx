import { Tabs } from 'expo-router/js-tabs';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText, Icon, type IconName } from '@/components/ui/primitives';
import { ta } from '@/constants/tamil';
import { colors, radius } from '@/constants/theme';
import { math } from '@math/tamil';

function tab(title: string, icon: IconName) {
  return {
    title,
    tabBarAccessibilityLabel: title,
    tabBarIcon: ({ focused }: { focused: boolean }) => <View style={[styles.icon, focused && styles.selected]}>
      <Icon name={icon} color={focused ? colors.white : colors.muted} size={20} />
    </View>,
    tabBarLabel: ({ focused }: { focused: boolean }) => <AppText color={focused ? colors.primaryDark : colors.muted} variant="small" style={styles.label}>{title}</AppText>,
  };
}

export default function TabsLayout() {
  const { fontScale } = useWindowDimensions();
  const { bottom } = useSafeAreaInsets();
  return <Tabs backBehavior="history" screenOptions={{
    headerShown: false, tabBarActiveTintColor: colors.primaryDark, tabBarInactiveTintColor: colors.muted,
    tabBarLabelPosition: 'below-icon',
    tabBarStyle: { backgroundColor: colors.paper, borderTopColor: colors.line, height: 75 + bottom + Math.max(0, fontScale - 1) * 54 },
    tabBarItemStyle: { borderRadius: radius.control, marginHorizontal: 3, marginVertical: 4 },
  }}>
    <Tabs.Screen name="index" options={tab(ta.home, 'home-outline')} />
    <Tabs.Screen name="practice" options={tab(ta.practiceTab, 'clipboard-outline')} />
    <Tabs.Screen name="math" options={tab(math.tab, 'calculator-outline')} />
    <Tabs.Screen name="about" options={tab(ta.aboutTab, 'information-circle-outline')} />
  </Tabs>;
}

const styles = StyleSheet.create({
  icon: { width: 49, height: 31, alignItems: 'center', justifyContent: 'center', borderRadius: radius.pill },
  selected: { backgroundColor: colors.primary },
  label: { textAlign: 'center', paddingHorizontal: 2 },
});
