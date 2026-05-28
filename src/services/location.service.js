import * as Location from 'expo-location';
import { GPS_TIMEOUT_MS } from '../constants/config';

function withTimeout(promise, timeoutMs) {
  let timer;
  const timeout = new Promise((resolve) => {
    timer = setTimeout(() => resolve(null), timeoutMs);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

export async function getGpsWithTimeout(timeoutMs) {
  const ms = typeof timeoutMs === 'number' && timeoutMs > 0 ? timeoutMs : GPS_TIMEOUT_MS;
  try {
    const perm = await Location.requestForegroundPermissionsAsync();
    if (!perm || perm.status !== 'granted') return null;

    const last = await Location.getLastKnownPositionAsync();
    if (last && last.coords && typeof last.coords.latitude === 'number' && typeof last.coords.longitude === 'number') {
      return { lat: last.coords.latitude, lng: last.coords.longitude };
    }

    const pos = await withTimeout(
      Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }),
      ms
    );
    if (!pos || !pos.coords) return null;
    const { latitude, longitude } = pos.coords;
    if (typeof latitude !== 'number' || typeof longitude !== 'number') return null;
    return { lat: latitude, lng: longitude };
  } catch {
    return null;
  }
}

