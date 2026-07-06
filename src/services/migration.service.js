import { SCHEMA_VERSION } from '../constants/config';
import { defaultSettingsV2 } from '../constants/schema';
import { safeJsonParse, isPlainObject } from '../utils/validation.utils';
import { formatDayOfWeek, hhmmToISO } from '../utils/time.utils';

function coerceLatLng(gps) {
  const lat = gps && typeof gps.latitude === 'number' ? gps.latitude : gps && typeof gps.lat === 'number' ? gps.lat : null;
  const lng =
    gps && typeof gps.longitude === 'number' ? gps.longitude : gps && typeof gps.lng === 'number' ? gps.lng : null;
  if (typeof lat !== 'number' || typeof lng !== 'number') return null;
  return { lat, lng };
}

function migrateRecordV1ToV2(r) {
  if (!r || typeof r !== 'object') return null;
  const id = r.id != null ? String(r.id) : '';
  const date = typeof r.date === 'string' ? r.date : '';
  if (!id || !date) return null;

  const dayOfWeek = typeof r.dayOfWeek === 'string' && r.dayOfWeek ? r.dayOfWeek : formatDayOfWeek(new Date());
  const timeInAt = typeof r.timeInAt === 'string' && r.timeInAt ? r.timeInAt : hhmmToISO(date, r.timeIn || '');
  const timeOutAt =
    typeof r.timeOutAt === 'string'
      ? r.timeOutAt || null
      : r.timeOut
        ? hhmmToISO(date, r.timeOut || '') || null
        : null;

  const inLoc =
    typeof r.location?.in === 'string' && r.location.in.trim()
      ? r.location.in.trim()
      : typeof r.timeInLocation === 'string' && r.timeInLocation.trim()
        ? r.timeInLocation.trim()
        : typeof r.locationType === 'string' && r.locationType.trim()
          ? r.locationType.trim()
          : '';
  const outLoc =
    typeof r.location?.out === 'string' && r.location.out.trim()
      ? r.location.out.trim()
      : typeof r.timeOutLocation === 'string' && r.timeOutLocation.trim()
        ? r.timeOutLocation.trim()
        : typeof r.locationType === 'string' && r.locationType.trim() && timeOutAt
          ? r.locationType.trim()
          : null;

  const gps = coerceLatLng(r.gps);
  const createdAt = typeof r.createdAt === 'string' && r.createdAt ? r.createdAt : timeInAt || new Date().toISOString();
  const updatedAt = typeof r.updatedAt === 'string' && r.updatedAt ? r.updatedAt : createdAt;

  return {
    id,
    date,
    dayOfWeek,
    timeInAt: timeInAt || new Date().toISOString(),
    timeOutAt: timeOutAt || null,
    location: { in: inLoc, out: outLoc },
    ...(gps ? { gps } : {}),
    createdAt,
    updatedAt,
    schemaVersion: SCHEMA_VERSION,
  };
}

export function migrateRecordsIfNeeded(raw) {
  const parsed = safeJsonParse(raw, null);
  const list = Array.isArray(parsed) ? parsed : [];

  let didMigrate = false;
  const next = [];
  for (const r of list) {
    if (!r || typeof r !== 'object') {
      didMigrate = true;
      continue;
    }
    if (r.schemaVersion === SCHEMA_VERSION && typeof r.timeInAt === 'string' && r.location && typeof r.location === 'object') {
      next.push(r);
      continue;
    }
    const v2 = migrateRecordV1ToV2(r);
    if (v2) next.push(v2);
    didMigrate = true;
  }

  next.sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
  return { data: next, didMigrate };
}

// Added on 2026-06-11: normalize auto time-out settings while keeping backward compatibility.
function normalizeAutoTimeOut(value, base) {
  const src = isPlainObject(value) ? value : {};
  const enabled = typeof src.enabled === 'boolean' ? src.enabled : base.autoTimeOut.enabled;
  let durationMinutes = Number(src.durationMinutes);
  if (!Number.isFinite(durationMinutes)) durationMinutes = base.autoTimeOut.durationMinutes;
  durationMinutes = Math.round(durationMinutes);
  if (durationMinutes < 1) durationMinutes = base.autoTimeOut.durationMinutes;
  if (durationMinutes > 24 * 60 - 1) durationMinutes = 24 * 60 - 1;
  return { enabled, durationMinutes };
}

export function migrateSettingsIfNeeded(raw) {
  const parsed = safeJsonParse(raw, null);
  const base = defaultSettingsV2();
  if (!parsed) return { data: base, didMigrate: true };

  if (isPlainObject(parsed) && parsed.schemaVersion === SCHEMA_VERSION && isPlainObject(parsed.reminder)) {
    const start = typeof parsed.reminder.start === 'string' ? parsed.reminder.start : base.reminder.start;
    const end = typeof parsed.reminder.end === 'string' ? parsed.reminder.end : base.reminder.end;
    const scheduledIds = Array.isArray(parsed.scheduledIds) ? parsed.scheduledIds.filter(Boolean).map(String) : [];
    const reminderEnabled = !!parsed.reminderEnabled;
    return {
      data: {
        reminderEnabled,
        reminder: { start, end },
        scheduledIds,
        autoTimeOut: normalizeAutoTimeOut(parsed.autoTimeOut, base),
        schemaVersion: SCHEMA_VERSION,
      },
      didMigrate: false,
    };
  }

  const reminderEnabled = !!(parsed && parsed.reminderEnabled);
  const start = typeof parsed?.startReminderTime === 'string' ? parsed.startReminderTime : base.reminder.start;
  const end = typeof parsed?.endReminderTime === 'string' ? parsed.endReminderTime : base.reminder.end;
  const scheduledIds = Array.isArray(parsed?.scheduledNotificationIds)
    ? parsed.scheduledNotificationIds.filter(Boolean).map(String)
    : Array.isArray(parsed?.scheduledIds)
      ? parsed.scheduledIds.filter(Boolean).map(String)
      : [];

  return {
    data: {
      reminderEnabled,
      reminder: { start, end },
      scheduledIds,
      autoTimeOut: normalizeAutoTimeOut(parsed?.autoTimeOut, base),
      schemaVersion: SCHEMA_VERSION,
    },
    didMigrate: true,
  };
}

