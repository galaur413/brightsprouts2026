import { TextStyle, Platform } from 'react-native';

export const fontFamilies = {
  regular: 'Raleway',
  title: 'SuperbusyActivity-Regular',
  outline: 'SuperbusyActivity-Outline',
} as const;

const ANDROID_RALEWAY: Record<string, string> = {
  '400': 'Raleway',
  '500': 'Raleway-Medium',
  '600': 'Raleway-SemiBold',
  '700': 'Raleway-Bold',
};

export const ralewayStyle = (weight: '400' | '500' | '600' | '700' = '400') => {
  if (Platform.OS === 'android') {
    return { fontFamily: ANDROID_RALEWAY[weight] || 'Raleway' };
  }
  return { fontFamily: 'Raleway' as string, fontWeight: weight as TextStyle['fontWeight'] };
};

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
  body: { fontSize: fontSizes.md, fontWeight: '500', lineHeight: 24 },
  bodyBold: { fontSize: fontSizes.md, fontWeight: '600', lineHeight: 24 },
  caption: { fontSize: fontSizes.sm, fontWeight: '500', lineHeight: 20 },
  small: { fontSize: fontSizes.xs, fontWeight: '500', lineHeight: 16 },
};

export type TypographyVariant = keyof typeof typography;
