import { addDays, format } from 'date-fns';
import { isValidHHMM } from './validation.utils';

export function getTodayDateKey(now) {
  const d = now instanceof Date ? now : new Date();
  return format(d, 'yyyy-MM-dd');
}

export function addDaysToDateKey(dateKey, days) {
  if (typeof dateKey !== 'string' || !dateKey) return '';
  const base = new Date(`${dateKey}T00:00:00`);
  const t = base.getTime();
  if (!Number.isFinite(t)) return '';
  const n = Number(days);
  if (!Number.isFinite(n)) return '';
  return format(addDays(base, n), 'yyyy-MM-dd');
}

export function formatDayOfWeek(now) {
  const d = now instanceof Date ? now : new Date();
  return format(d, 'EEEE');
}

export function formatTimeFromISO(iso) {
  if (!iso) return '';
  const t = Date.parse(String(iso));
  if (!Number.isFinite(t)) return '';
  try {
    return format(new Date(t), 'HH:mm');
  } catch {
    return '';
  }
}

export function formatDateTimeFromISO(iso) {
  if (!iso) return '';
  const t = Date.parse(String(iso));
  if (!Number.isFinite(t)) return '';
  try {
    return format(new Date(t), 'yyyy-MM-dd HH:mm');
  } catch {
    return '';
  }
}

export function hhmmToISO(dateKey, hhmm) {
  if (typeof dateKey !== 'string' || !dateKey) return '';
  if (!isValidHHMM(hhmm)) return '';
  const d = new Date(`${dateKey}T${hhmm}:00`);
  const t = d.getTime();
  if (!Number.isFinite(t)) return '';
  return d.toISOString();
}

// Added on 2026-06-11: format a remaining millisecond span as H:MM:SS (or M:SS under an hour).
export function formatCountdown(ms) {
  const total = Math.max(0, Math.floor(Number(ms) / 1000));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;
  const mm = String(minutes).padStart(2, '0');
  const ss = String(seconds).padStart(2, '0');
  if (hours > 0) return `${hours}:${mm}:${ss}`;
  return `${minutes}:${ss}`;
}

// Added on 2026-06-11: render a minute count as a short "Xh Ym" / "Ym" label.
export function formatDurationMinutes(minutes) {
  const n = Math.max(0, Math.round(Number(minutes) || 0));
  const h = Math.floor(n / 60);
  const m = n % 60;
  if (h > 0 && m > 0) return `${h}h ${m}m`;
  if (h > 0) return `${h}h`;
  return `${m}m`;
}
