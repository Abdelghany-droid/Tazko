export const APP_NAME =
  process.env.EXPO_PUBLIC_APP_NAME?.trim() || '[APP_NAME]';

export const API_URL =
  process.env.EXPO_PUBLIC_API_URL?.replace(/\/$/, '') || 'http://localhost:3001';

export const TITLE_MAX = 200;
export const NOTES_MAX = 2000;
export const PASSWORD_MIN = 8;
