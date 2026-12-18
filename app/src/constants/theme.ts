export const colors = {
  page: '#F4F5EF',
  paper: '#FFFFFF',
  white: '#FFFFFF',
  text: '#28362E',
  textStrong: '#16271E',
  muted: '#526258',
  primary: '#196044',
  primaryDark: '#104831',
  sage: '#E7F0E7',
  input: '#F6F7F1',
  line: '#DDE4DA',
  lineStrong: '#798B80',
  focus: '#A37428',
  forest: '#13382A',
  forestLight: '#24523E',
  forestLine: '#577F69',
  onForest: '#DFEDE1',
  gold: '#EDC36A',
  goldLine: '#C19239',
  goldLight: '#F3D392',
  green: '#216044',
  mint: '#E7F4E9',
  greenLine: '#B0D5BD',
  red: '#A12437',
  rose: '#FCEEF0',
  redLine: '#E7B9C1',
  yellow: '#FBF3DF',
  yellowText: '#684610',
  yellowLine: '#E6CD98',
  backdrop: 'rgba(13, 31, 22, 0.54)',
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
  heading: { size: 20, line: 28, tamilLine: 32, weight: '600', tamilFont: font.bold },
  title: { size: 24, line: 32, tamilLine: 36, weight: '700', tamilFont: font.bold },
  hero: { size: 30, line: 38, tamilLine: 44, weight: '700', tamilFont: font.bold },
} as const;

export const contentWidth = 640;
export const gradeColors = {
  4: { ink: colors.primaryDark, icon: colors.sage },
  5: { ink: colors.yellowText, icon: colors.yellow },
} as const;
