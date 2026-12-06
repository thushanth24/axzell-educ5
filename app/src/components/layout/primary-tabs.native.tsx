import Ionicons from '@expo/vector-icons/Ionicons';
import { NativeTabs } from 'expo-router/native-tabs';
import { Platform } from 'react-native';
import { ta } from '@/constants/tamil';
import { colors } from '@/constants/theme';
import { math } from '@/constants/math-copy';

export default function PrimaryTabs() {
  // The iOS screen frame applies the tab bar inset to both the scroll view and its footer.
  const disableAutomaticContentInsets = Platform.OS === 'ios';

  return (
    <NativeTabs
      backBehavior="history"
      tintColor={colors.primaryDark}
      iconColor={{ default: colors.muted, selected: colors.primaryDark }}
      labelStyle={{ default: { color: colors.muted }, selected: { color: colors.primaryDark } }}
      backgroundColor={colors.paper}
      indicatorColor={colors.sage}
      labelVisibilityMode="labeled"
      minimizeBehavior="never"
    >
      <NativeTabs.Trigger name="index" disableAutomaticContentInsets={disableAutomaticContentInsets}>
        <NativeTabs.Trigger.Label>{ta.home}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon
          sf={{ default: 'house', selected: 'house.fill' }}
          src={<NativeTabs.Trigger.VectorIcon family={Ionicons} name="home-outline" />}
        />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="practice" disableAutomaticContentInsets={disableAutomaticContentInsets}>
        <NativeTabs.Trigger.Label>{ta.practiceTab}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon
          sf={{ default: 'list.clipboard', selected: 'list.clipboard.fill' }}
          src={<NativeTabs.Trigger.VectorIcon family={Ionicons} name="clipboard-outline" />}
        />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="math" disableAutomaticContentInsets={disableAutomaticContentInsets}>
        <NativeTabs.Trigger.Label>{math.tab}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon
          sf={{ default: 'plusminus.circle', selected: 'plusminus.circle.fill' }}
          src={<NativeTabs.Trigger.VectorIcon family={Ionicons} name="calculator-outline" />}
        />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="about" disableAutomaticContentInsets={disableAutomaticContentInsets}>
        <NativeTabs.Trigger.Label>{ta.aboutTab}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon
          sf={{ default: 'info.circle', selected: 'info.circle.fill' }}
          src={<NativeTabs.Trigger.VectorIcon family={Ionicons} name="information-circle-outline" />}
        />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
