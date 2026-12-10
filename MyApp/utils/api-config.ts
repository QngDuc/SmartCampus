import { Platform } from 'react-native';

const webApiBaseUrl = Platform.OS === 'web' ? process.env.EXPO_PUBLIC_WEB_API_BASE_URL : undefined;
const localWebApiBaseUrl = Platform.OS === 'web' && __DEV__ ? 'http://localhost:3000' : undefined;

export const API_BASE_URL =
  (webApiBaseUrl || process.env.EXPO_PUBLIC_API_BASE_URL || localWebApiBaseUrl || 'https://smartcampus-o189.onrender.com')
    .replace(/\/+$/, '');
