import { Tabs } from 'expo-router/js-tabs';
import { StyleSheet, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText, Icon, type IconName } from '@/components/ui/primitives';
import { ta } from '@/constants/tamil';
import { colors } from '@/constants/theme';

function tab(title: string, icon: IconName) {
  return {
    title,
    tabBarAccessibilityLabel: title,
    tabBarIcon: ({ focused }: { focused: boolean }) => <Icon name={icon} color={focused ? colors.primaryDark : colors.muted} size={22} />,
    tabBarLabel: ({ focused }: { focused: boolean }) => <AppText color={focused ? colors.primaryDark : colors.muted} variant="small" style={styles.label}>{title}</AppText>,
  };
}

export default function TabsLayout() {
  const { fontScale } = useWindowDimensions();
  const { bottom } = useSafeAreaInsets();
  return <Tabs backBehavior="history" screenOptions={{
    headerShown: false, tabBarActiveTintColor: colors.primaryDark, tabBarInactiveTintColor: colors.muted,
    tabBarActiveBackgroundColor: colors.purple, tabBarLabelPosition: 'below-icon',
    tabBarStyle: { backgroundColor: colors.white, borderTopColor: colors.line, height: 86 + bottom + Math.max(0, fontScale - 1) * 48 },
    tabBarItemStyle: { borderRadius: 12, overflow: 'hidden', marginHorizontal: 4, marginVertical: 4 },
  }}>
    <Tabs.Screen name="index" options={tab(ta.home, 'home-outline')} />
    <Tabs.Screen name="practice" options={tab(ta.practiceTab, 'clipboard-outline')} />
    <Tabs.Screen name="about" options={tab(ta.about, 'information-circle-outline')} />
  </Tabs>;
}

const styles = StyleSheet.create({ label: { textAlign: 'center', paddingHorizontal: 2 } });
