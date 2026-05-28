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
