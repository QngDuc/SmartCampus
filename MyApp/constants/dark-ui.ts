import type { TextStyle } from 'react-native';

export const darkColors = {
  background: '#0C1529',
  card: '#14223A',
  text: '#F5F8FF',
  muted: '#A9B9D1',
  border: '#2D4162',
  input: '#14223A',
  primary: '#325CE8',
  subtle: '#1D3052',
  accent: '#2AFFCC',
  link: '#B9C9FF',
  danger: '#FFB6C0',
  dangerSurface: '#4B2336',
  brandStart: '#14264E',
  brandEnd: '#254394',
};

export const darkFontAssets = {
  BeVietnamRegular: require('@/assets/fonts/BeVietnamPro-Regular.ttf'),
  BeVietnamMedium: require('@/assets/fonts/BeVietnamPro-Medium.ttf'),
  BeVietnamSemibold: require('@/assets/fonts/BeVietnamPro-SemiBold.ttf'),
  BeVietnamBold: require('@/assets/fonts/BeVietnamPro-Bold.ttf'),
};

export function darkText(weight?: TextStyle['fontWeight']): TextStyle {
  const numericWeight = weight === 'bold' ? 700 : Number(weight ?? 400);
  const fontFamily = numericWeight >= 700 ? 'BeVietnamBold'
    : numericWeight >= 600 ? 'BeVietnamSemibold'
    : numericWeight >= 500 ? 'BeVietnamMedium' : 'BeVietnamRegular';

  return { fontFamily, fontWeight: 'normal' };
}
