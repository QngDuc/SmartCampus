import { Platform } from 'react-native';

const webApiBaseUrl = Platform.OS === 'web' ? process.env.EXPO_PUBLIC_WEB_API_BASE_URL : undefined;

export const API_BASE_URL =
  (webApiBaseUrl || process.env.EXPO_PUBLIC_API_BASE_URL || 'https://smartcampus-o189.onrender.com')
    .replace(/\/+$/, '');
