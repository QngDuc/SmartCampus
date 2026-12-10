import type { TextStyle } from 'react-native';

export const darkColors = {
  background: '#0D2237',
  card: '#16334D',
  text: '#FEFEFE',
  muted: '#BFD4E7',
  border: '#3B5F7D',
  input: '#122E48',
  primary: '#1562A8',
  subtle: '#214664',
  accent: '#2AFFCC',
  link: '#ADD7FA',
  danger: '#FFB6C0',
  dangerSurface: '#4B2336',
};

export const brandYellow = '#FBF115';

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
