export const colors = {
  page: '#F4F7F5',
  paper: '#FFFFFF',
  white: '#FFFFFF',
  text: '#28362E',
  textStrong: '#16271E',
  muted: '#526258',
  primary: '#105B43',
  primaryDark: '#104831',
  sage: '#E2F3EB',
  input: '#F2F6F4',
  line: '#DDE4DA',
  lineStrong: '#798B80',
  focus: '#A37428',
  forest: '#104B3C',
  sky: '#E3EDFC',
  blue: '#284977',
  blueLine: '#BDCEE8',
  cream: '#FFF5D9',
  forestLight: '#24523E',
  forestLine: '#577F69',
  onForest: '#DFEDE1',
  gold: '#FFCF67',
  goldLine: '#C19239',
  goldLight: '#FFD574',
  green: '#216044',
  mint: '#DFF3E6',
  greenLine: '#B0D5BD',
  red: '#923624',
  rose: '#FFE5D9',
  redLine: '#E7B9C1',
  yellow: '#FBF3DF',
  yellowText: '#684610',
  yellowLine: '#E6CD98',
  backdrop: 'rgba(13, 31, 22, 0.54)',
  videoBackground: '#000000',
} as const;

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24, section: 32, wide: 40 } as const;
export const radius = { small: 8, icon: 12, control: 12, card: 16, hero: 20, pill: 999 } as const;
export const size = { touch: 48, button: 52, icon: 20, iconSmall: 16, tile: 40 } as const;
export const motion = { transition: 180, progress: 220 } as const;
export const elevation = { dialog: '0 12px 32px rgba(13, 31, 22, 0.18)' } as const;

export const font = { regular: 'TamilRegular', medium: 'TamilMedium', bold: 'TamilBold' } as const;
export const typography = {
  small: { size: 13, line: 20, tamilLine: 22, weight: '400', tamilFont: font.regular },
  body: { size: 16, line: 24, tamilLine: 26, weight: '400', tamilFont: font.regular },
  label: { size: 15, line: 22, tamilLine: 24, weight: '600', tamilFont: font.medium },
  question: { size: 20, line: 30, tamilLine: 32, weight: '500', tamilFont: font.medium },
  heading: { size: 20, line: 28, tamilLine: 32, weight: '600', tamilFont: font.bold },
  title: { size: 24, line: 32, tamilLine: 36, weight: '700', tamilFont: font.bold },
  hero: { size: 30, line: 38, tamilLine: 44, weight: '700', tamilFont: font.bold },
} as const;

export const contentWidth = 640;
export const gradeColors = {
  4: { ink: colors.primaryDark, icon: colors.sage },
  5: { ink: colors.yellowText, icon: colors.yellow },
} as const;
