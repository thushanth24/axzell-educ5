import { Platform, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { space } from '@/constants/theme';

export const windowBreakpoints = { medium: 600, expanded: 840, large: 1200, extraLarge: 1600 } as const;
export type WindowWidthClass = 'compact' | keyof typeof windowBreakpoints;

export function classifyWindowWidth(width: number): WindowWidthClass {
  if (width >= windowBreakpoints.extraLarge) return 'extraLarge';
  if (width >= windowBreakpoints.large) return 'large';
  if (width >= windowBreakpoints.expanded) return 'expanded';
  if (width >= windowBreakpoints.medium) return 'medium';
  return 'compact';
}

export function useResponsiveLayout() {
  const { width, height, fontScale } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const availableWidth = Math.max(0, width - insets.left - insets.right);
  const availableHeight = Math.max(0, height - insets.top - insets.bottom);
  const widthClass = classifyWindowWidth(width);
  const short = availableHeight < 480;
  const readingWidth = availableWidth / Math.max(1, fontScale);
  // Keep the phone tab bar mounted in the same position during iOS video rotation.
  const iPhone = Platform.OS === 'ios' && !Platform.isPad;
  const navigation = !iPhone && width >= windowBreakpoints.medium && availableHeight >= Math.max(360, 240 * fontScale) && readingWidth >= 480
    ? width >= windowBreakpoints.large && readingWidth >= 900 ? 'sidebar' : 'rail'
    : 'bottom';
  const gutter = availableWidth < 360 ? space.md : widthClass === 'compact' ? space.xl : space.xxl;

  return {
    width, height, fontScale, widthClass, availableWidth, availableHeight, short, readingWidth,
    navigation, gutter, landscape: width > height,
    compact: widthClass === 'compact',
    workspaceWidth: widthClass === 'extraLarge' ? 1280 : widthClass === 'large' ? 1120 : 960,
    splitQuiz: availableWidth >= windowBreakpoints.expanded && readingWidth >= 760 && !short,
    splitLogin: availableWidth >= windowBreakpoints.expanded && readingWidth >= 760 && !short,
    stackHeaderActions: readingWidth < 300,
    stackQuizActions: readingWidth < 260,
    scrollFooter: short || fontScale >= 1.8,
    wrapReviewFilters: widthClass !== 'compact' && !short && readingWidth >= 480,
    compactPhoto: availableHeight < 700,
  } as const;
}
