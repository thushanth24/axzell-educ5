import { Tabs } from 'expo-router/js-tabs';
import { Platform, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText, Icon, type IconName } from '@/components/ui/primitives';
import { ta } from '@/constants/tamil';
import { colors, font, radius } from '@/constants/theme';
import { math } from '@math/tamil';

function tab(title: string, activeIcon: IconName, inactiveIcon: IconName) {
  return {
    title,
    tabBarAccessibilityLabel: title,
    tabBarIcon: ({ focused }: { focused: boolean }) => (
      <View style={[styles.iconPill, focused && styles.iconPillActive]}>
        <Icon
          name={focused ? activeIcon : inactiveIcon}
          color={focused ? colors.white : colors.muted}
          size={21}
        />
      </View>
    ),
    tabBarLabel: ({ focused }: { focused: boolean }) => (
      <AppText
        color={focused ? colors.primaryDark : colors.muted}
        variant="small"
        style={[styles.label, focused && styles.labelActive]}
        numberOfLines={1}
      >
        {title}
      </AppText>
    ),
  };
}

const tabShadow = Platform.select({
  ios: {
    shadowColor: '#0b1e16',
    shadowOpacity: 0.06,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: -3 },
  },
  android: { elevation: 8 },
  default: {},
});

export default function TabsLayout() {
  const { fontScale } = useWindowDimensions();
  const { bottom } = useSafeAreaInsets();
  const bottomPad = Math.max(bottom, 6);

  return (
    <Tabs
      backBehavior="history"
      screenOptions={{
        headerShown: false,
        tabBarHideOnKeyboard: true,
        tabBarActiveTintColor: colors.primaryDark,
        tabBarInactiveTintColor: colors.muted,
        tabBarLabelPosition: 'below-icon',
        tabBarStyle: {
          backgroundColor: colors.paper,
          borderTopColor: colors.lineStrong,
          borderTopWidth: StyleSheet.hairlineWidth,
          height: 60 + bottomPad + Math.max(0, fontScale - 1) * 26,
          paddingTop: 6,
          paddingBottom: bottomPad,
          paddingHorizontal: 8,
          ...tabShadow,
        },
        tabBarItemStyle: {
          borderRadius: radius.control,
          paddingVertical: 2,
          gap: 2,
        },
      }}
    >
      <Tabs.Screen name="index" options={tab(ta.home, 'home', 'home-outline')} />
      <Tabs.Screen name="practice" options={tab(ta.practiceTab, 'clipboard', 'clipboard-outline')} />
      <Tabs.Screen name="math" options={tab(math.tab, 'calculator', 'calculator-outline')} />
      <Tabs.Screen name="about" options={tab(ta.aboutTab, 'information-circle', 'information-circle-outline')} />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  iconPill: {
    width: 54,
    height: 30,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.pill,
  },
  iconPillActive: {
    backgroundColor: colors.primaryDark,
  },
  label: {
    textAlign: 'center',
    fontFamily: font.medium,
    fontSize: 11,
    lineHeight: 15,
  },
  labelActive: {
    fontFamily: font.bold,
  },
});
