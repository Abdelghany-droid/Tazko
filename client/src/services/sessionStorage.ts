import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { SessionTokens, User } from '../types';

const SESSION_KEY = 'session_tokens';
const USER_KEY = 'session_user';

async function setItem(key: string, value: string) {
  if (Platform.OS === 'web') {
    await AsyncStorage.setItem(key, value);
    return;
  }
  await SecureStore.setItemAsync(key, value);
}

async function getItem(key: string) {
  if (Platform.OS === 'web') {
    return AsyncStorage.getItem(key);
  }
  return SecureStore.getItemAsync(key);
}

async function deleteItem(key: string) {
  if (Platform.OS === 'web') {
    await AsyncStorage.removeItem(key);
    return;
  }
  await SecureStore.deleteItemAsync(key);
}

export async function saveSession(user: User, session: SessionTokens) {
  await setItem(SESSION_KEY, JSON.stringify(session));
  await setItem(USER_KEY, JSON.stringify(user));
}

export async function loadSession(): Promise<{
  user: User;
  session: SessionTokens;
} | null> {
  const [sessionRaw, userRaw] = await Promise.all([
    getItem(SESSION_KEY),
    getItem(USER_KEY),
  ]);
  if (!sessionRaw || !userRaw) return null;

  try {
    const session = JSON.parse(sessionRaw) as SessionTokens;
    const user = JSON.parse(userRaw) as User;
    if (!session.accessToken || !user.id) return null;
    return { user, session };
  } catch {
    return null;
  }
}

export async function clearSession() {
  await Promise.all([deleteItem(SESSION_KEY), deleteItem(USER_KEY)]);
}
