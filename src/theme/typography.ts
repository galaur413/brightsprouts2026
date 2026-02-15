import { TextStyle } from 'react-native';

export const fontFamilies = {
  regular: 'SuperbusyActivity-Text',
  title: 'SuperbusyActivity-Regular',
  outline: 'SuperbusyActivity-Outline',
} as const;

export const fontSizes = {
  xs: 12,
  sm: 14,
  md: 16,
  lg: 20,
  xl: 24,
  xxl: 32,
  hero: 48,
} as const;

export const typography: Record<string, TextStyle> = {
  hero: { fontSize: fontSizes.hero, fontWeight: '700', lineHeight: 56 },
  h1: { fontSize: fontSizes.xxl, fontWeight: '700', lineHeight: 40 },
  h2: { fontSize: fontSizes.xl, fontWeight: '600', lineHeight: 32 },
  h3: { fontSize: fontSizes.lg, fontWeight: '600', lineHeight: 28 },
  body: { fontSize: fontSizes.md, fontWeight: '400', lineHeight: 24 },
  bodyBold: { fontSize: fontSizes.md, fontWeight: '600', lineHeight: 24 },
  caption: { fontSize: fontSizes.sm, fontWeight: '400', lineHeight: 20 },
  small: { fontSize: fontSizes.xs, fontWeight: '400', lineHeight: 16 },
};

export type TypographyVariant = keyof typeof typography;
