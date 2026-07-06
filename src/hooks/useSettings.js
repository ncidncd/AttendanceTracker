import { useCallback, useEffect, useMemo, useState } from 'react';
import { SETTINGS_KEY } from '../constants/storageKeys';
import { AUTO_TIMEOUT_MAX_MINUTES, AUTO_TIMEOUT_MIN_MINUTES } from '../constants/config';
import { defaultSettingsV2 } from '../constants/schema';
import * as storage from '../services/storage.service';
import { migrateSettingsIfNeeded } from '../services/migration.service';
import { cancelReminder, requestPermission, scheduleDailyReminder } from '../services/notification.service';
import { isValidHHMM } from '../utils/validation.utils';

function parseHHMM(value) {
  if (!isValidHHMM(value)) return null;
  const [hh, mm] = value.split(':').map((x) => Number(x));
  if (!Number.isFinite(hh) || !Number.isFinite(mm)) return null;
  return { hour: hh, minute: mm };
}

export function useSettings() {
  const [settings, setSettings] = useState(() => defaultSettingsV2());
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const raw = await storage.get(SETTINGS_KEY);
        const migrated = migrateSettingsIfNeeded(raw);
        if (migrated.didMigrate) await storage.set(SETTINGS_KEY, migrated.data);
        if (mounted) setSettings(migrated.data);
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const updateReminder = useCallback(async (part, value) => {
    const nextValue = String(value || '');
    if (!isValidHHMM(nextValue)) return false;
    setBusy(true);
    try {
      const next = {
        ...settings,
        reminder: {
          ...settings.reminder,
          [part]: nextValue,
        },
      };

      // Commented on 2026-05-21: previous implementation saved new reminder time without rescheduling active notifications.
      // await storage.set(SETTINGS_KEY, next);
      // setSettings(next);
      // return true;

      if (next.reminderEnabled) {
        const ok = await requestPermission();
        if (!ok) return false;

        await cancelReminder(settings.scheduledIds);
        const start = parseHHMM(next.reminder.start);
        const end = parseHHMM(next.reminder.end);
        if (!start || !end) return false;

        const startId = await scheduleDailyReminder(start.hour, start.minute);
        const endId = await scheduleDailyReminder(end.hour, end.minute);
        next.scheduledIds = [startId, endId].filter(Boolean);
      }

      await storage.set(SETTINGS_KEY, next);
      setSettings(next);
      return true;
    } finally {
      setBusy(false);
    }
  }, [settings]);

  const enableReminders = useCallback(async () => {
    setBusy(true);
    try {
      const ok = await requestPermission();
      if (!ok) return { ok: false, reason: 'permission_denied' };

      await cancelReminder(settings.scheduledIds);
      const start = parseHHMM(settings.reminder.start);
      const end = parseHHMM(settings.reminder.end);
      if (!start || !end) return { ok: false, reason: 'invalid_time' };

      const startId = await scheduleDailyReminder(start.hour, start.minute);
      const endId = await scheduleDailyReminder(end.hour, end.minute);
      const scheduledIds = [startId, endId].filter(Boolean);

      const next = { ...settings, reminderEnabled: true, scheduledIds };
      await storage.set(SETTINGS_KEY, next);
      setSettings(next);
      return { ok: true };
    } finally {
      setBusy(false);
    }
  }, [settings]);

  const disableReminders = useCallback(async () => {
    setBusy(true);
    try {
      await cancelReminder(settings.scheduledIds);
      const next = { ...settings, reminderEnabled: false, scheduledIds: [] };
      await storage.set(SETTINGS_KEY, next);
      setSettings(next);
      return { ok: true };
    } finally {
      setBusy(false);
    }
  }, [settings]);

  // Added on 2026-06-11: update auto time-out enabled flag and/or max work duration (minutes).
  const updateAutoTimeOut = useCallback(async (patch) => {
    setBusy(true);
    try {
      const current = settings.autoTimeOut || { enabled: true, durationMinutes: 600 };
      const nextEnabled = typeof patch?.enabled === 'boolean' ? patch.enabled : current.enabled;

      let nextDuration = current.durationMinutes;
      if (patch?.durationMinutes != null) {
        const n = Math.round(Number(patch.durationMinutes));
        if (!Number.isFinite(n) || n < AUTO_TIMEOUT_MIN_MINUTES || n > AUTO_TIMEOUT_MAX_MINUTES) {
          return { ok: false, reason: 'invalid_duration' };
        }
        nextDuration = n;
      }

      const next = {
        ...settings,
        autoTimeOut: { enabled: nextEnabled, durationMinutes: nextDuration },
      };
      await storage.set(SETTINGS_KEY, next);
      setSettings(next);
      return { ok: true };
    } finally {
      setBusy(false);
    }
  }, [settings]);

  const derived = useMemo(() => {
    return {
      reminderEnabled: !!settings.reminderEnabled,
      scheduledCount: (settings.scheduledIds || []).length,
      autoTimeOutEnabled: !!settings.autoTimeOut?.enabled,
      autoTimeOutMinutes: Number(settings.autoTimeOut?.durationMinutes) || 0,
    };
  }, [settings]);

  return {
    settings,
    loading,
    busy,
    updateReminder,
    enableReminders,
    disableReminders,
    updateAutoTimeOut,
    derived,
  };
}

