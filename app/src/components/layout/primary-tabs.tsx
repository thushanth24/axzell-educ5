import { Tabs } from 'expo-router/js-tabs';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText, Icon, type IconName } from '@/components/ui/primitives';
import { ta } from '@/constants/tamil';
import { colors, radius, size, space } from '@/constants/theme';

function tab(title: string, activeIcon: IconName, inactiveIcon: IconName, compact: boolean) {
  return {
    title,
    tabBarAccessibilityLabel: title,
    tabBarIcon: ({ focused }: { focused: boolean }) => (
      <View style={[styles.iconPill, focused && styles.activeIconPill]}>
        <Icon
          name={focused ? activeIcon : inactiveIcon}
          color={focused ? colors.primaryDark : colors.textStrong}
          size={size.icon}
        />
      </View>
    ),
    tabBarLabel: ({ focused }: { focused: boolean }) => (
      <AppText
        color={focused ? colors.primaryDark : colors.muted}
        variant="small"
        style={[styles.label, compact && styles.compactLabel, focused && styles.labelActive]}
        numberOfLines={2}
      >
        {title}
      </AppText>
    ),
  };
}

export default function PrimaryTabs() {
  const { fontScale, width } = useWindowDimensions();
  const { bottom } = useSafeAreaInsets();
  const bottomPad = Math.max(bottom, space.sm);
  const compact = width < 360;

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
          borderColor: colors.line,
          borderTopWidth: StyleSheet.hairlineWidth,
          height: 68 + bottomPad + Math.max(0, fontScale - 1) * space.section,
          paddingTop: space.xs,
          paddingBottom: bottomPad,
        },
      }}
    >
      <Tabs.Screen name="index" options={tab(ta.home, 'home', 'home-outline', compact)} />
      <Tabs.Screen name="practice" options={tab(ta.practiceTab, 'clipboard', 'clipboard-outline', compact)} />
      <Tabs.Screen name="recordings" options={tab(ta.videosTab, 'videocam', 'videocam-outline', compact)} />
      <Tabs.Screen name="about" options={tab(ta.aboutTab, 'information-circle', 'information-circle-outline', compact)} />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  iconPill: {
    width: size.touch,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.pill,
  },
  activeIconPill: { backgroundColor: colors.sage },
  label: {
    textAlign: 'center',
    fontSize: 12,
    lineHeight: 16,
    // Use the tab item's horizontal padding for labels at larger browser text sizes.
    alignSelf: 'stretch',
    marginHorizontal: -space.xs,
    fontWeight: '500',
    flexShrink: 0,
  },
  labelActive: {
    fontWeight: '600',
  },
  compactLabel: { fontSize: 11 },
});
