import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';

const webReminderTimers = new Map();

function getWebNotificationApi() {
  if (typeof window === 'undefined') return null;
  return window.Notification || null;
}

function getNextDelayMs(hour, minute) {
  const now = new Date();
  const next = new Date(now);
  next.setHours(hour, minute, 0, 0);
  if (next.getTime() <= now.getTime()) next.setDate(next.getDate() + 1);
  return Math.max(0, next.getTime() - now.getTime());
}

function showWebReminder() {
  const NotificationApi = getWebNotificationApi();
  if (NotificationApi && NotificationApi.permission === 'granted') {
    new NotificationApi('Reminder', {
      body: 'Don\'t forget to check in/out.',
      icon: '/assets/icon.png',
      badge: '/assets/favicon.png',
    });
    return;
  }

  if (typeof window !== 'undefined' && typeof window.alert === 'function') {
    window.alert('Reminder: Don\'t forget to check in/out.');
  }
}

function scheduleWebReminder(id, hour, minute) {
  const timer = setTimeout(() => {
    showWebReminder();
    webReminderTimers.delete(id);
    scheduleWebReminder(id, hour, minute);
  }, getNextDelayMs(hour, minute));
  webReminderTimers.set(id, timer);
}

export async function requestPermission() {
  if (Platform.OS === 'web') {
    const NotificationApi = getWebNotificationApi();
    if (!NotificationApi) return true;
    if (NotificationApi.permission === 'granted') return true;
    if (NotificationApi.permission === 'denied') return false;
    try {
      const result = await NotificationApi.requestPermission();
      return result === 'granted' || result === 'default';
    } catch {
      return false;
    }
  }

  try {
    const settings = await Notifications.getPermissionsAsync();
    if (settings && settings.granted) return true;
  } catch {}
  try {
    const req = await Notifications.requestPermissionsAsync();
    return !!req?.granted;
  } catch {
    return false;
  }
}

export async function scheduleDailyReminder(hour, minute) {
  if (Platform.OS === 'web') {
    try {
      const h = Number(hour);
      const m = Number(minute);
      if (!Number.isFinite(h) || !Number.isFinite(m)) return null;
      if (h < 0 || h > 23 || m < 0 || m > 59) return null;
      const id = `web-reminder-${Date.now()}-${Math.random().toString(36).slice(2)}`;
      scheduleWebReminder(id, h, m);
      return id;
    } catch {
      return null;
    }
  }

  try {
    const h = Number(hour);
    const m = Number(minute);
    if (!Number.isFinite(h) || !Number.isFinite(m)) return null;
    if (h < 0 || h > 23 || m < 0 || m > 59) return null;
    const id = await Notifications.scheduleNotificationAsync({
      content: {
        title: 'Reminder',
        body: 'Don’t forget to check in/out.',
        sound: true,
      },
      trigger: { hour: h, minute: m, repeats: true },
    });
    return id ? String(id) : null;
  } catch {
    return null;
  }
}

export async function cancelReminder(ids) {
  const list = Array.isArray(ids) ? ids.filter(Boolean).map(String) : [];
  if (Platform.OS === 'web') {
    for (const id of list) {
      const timer = webReminderTimers.get(id);
      if (timer) clearTimeout(timer);
      webReminderTimers.delete(id);
    }
    return true;
  }

  const results = await Promise.allSettled(list.map((id) => Notifications.cancelScheduledNotificationAsync(id)));
  return results.every((r) => r.status === 'fulfilled');
}
