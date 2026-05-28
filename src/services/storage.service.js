import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

function getWebStorage() {
  if (Platform.OS !== 'web') return null;
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage || null;
  } catch {
    return null;
  }
}

export async function get(key) {
  const webStorage = getWebStorage();
  if (webStorage) return webStorage.getItem(key);

  // Commented on 2026-05-25: previous implementation always used AsyncStorage, which was less explicit for PWA persistence.
  // return AsyncStorage.getItem(key);
  return AsyncStorage.getItem(key);
}

export async function set(key, value) {
  const raw = typeof value === 'string' ? value : JSON.stringify(value);
  const webStorage = getWebStorage();
  if (webStorage) {
    webStorage.setItem(key, raw);
    return undefined;
  }

  // Commented on 2026-05-25: previous implementation always wrote through AsyncStorage on every platform.
  // return AsyncStorage.setItem(key, raw);
  return AsyncStorage.setItem(key, raw);
}

export async function multiSet(pairs) {
  const safePairs = Array.isArray(pairs) ? pairs : [];
  const next = safePairs.map(([k, v]) => [k, typeof v === 'string' ? v : JSON.stringify(v)]);
  const webStorage = getWebStorage();
  if (webStorage) {
    for (const [k, v] of next) webStorage.setItem(k, v);
    return undefined;
  }

  // Commented on 2026-05-25: previous implementation always delegated batch writes to AsyncStorage.
  // return AsyncStorage.multiSet(next);
  return AsyncStorage.multiSet(next);
}

