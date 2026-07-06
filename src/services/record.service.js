import { RECORDS_KEY, DELETED_RECORDS_KEY } from '../constants/storageKeys';
import { RECYCLE_BIN_MAX_AGE_DAYS, SCHEMA_VERSION, GPS_TIMEOUT_MS } from '../constants/config';
import * as storage from './storage.service';
import { migrateRecordsIfNeeded } from './migration.service';
import { generateId } from '../utils/id.utils';
import { formatDayOfWeek, getTodayDateKey } from '../utils/time.utils';
import { getGpsWithTimeout } from './location.service';
import { safeJsonParse } from '../utils/validation.utils';

let writeQueue = Promise.resolve();

function runExclusive(task) {
  writeQueue = writeQueue.then(task, task);
  return writeQueue;
}

function findMostRecentOpenRecord(records, nowIso) {
  const list = Array.isArray(records) ? records : [];
  let best = null;
  let bestInMs = -Infinity;
  for (const r of list) {
    if (!r || typeof r !== 'object') continue;
    if (!r.timeInAt || r.timeOutAt) continue;
    const inMs = Date.parse(String(r.timeInAt));
    if (!Number.isFinite(inMs)) continue;
    if (inMs > bestInMs) {
      bestInMs = inMs;
      best = r;
    }
  }
  return best;
}

function pruneDeletedRecords(list, nowIso) {
  const nowMs = Date.parse(String(nowIso || '')) || Date.now();
  const maxAgeMs = RECYCLE_BIN_MAX_AGE_DAYS * 24 * 60 * 60 * 1000;
  const arr = Array.isArray(list) ? list : [];
  return arr.filter((r) => {
    if (!r || typeof r !== 'object') return false;
    const t = Date.parse(String(r.deletedAt || ''));
    if (!Number.isFinite(t)) return false;
    return nowMs - t <= maxAgeMs;
  });
}

function isValidIsoDateTime(value) {
  if (value == null) return false;
  const t = Date.parse(String(value));
  return Number.isFinite(t);
}

// Added on 2026-06-11: normalize an auto time-out deadline (must be a valid time after time-in).
function normalizeAutoDeadline(value, afterIso) {
  if (value == null || value === '') return null;
  const ms = Date.parse(String(value));
  if (!Number.isFinite(ms)) return null;
  const afterMs = Date.parse(String(afterIso));
  if (Number.isFinite(afterMs) && ms <= afterMs) return null;
  return new Date(ms).toISOString();
}

function sanitizeLocation(location) {
  if (!location || typeof location !== 'object') return null;
  const inputIn = location.in == null ? '' : String(location.in).trim();
  const inputOut = location.out == null ? null : String(location.out).trim();
  return {
    in: inputIn,
    out: inputOut || null,
  };
}

function sanitizeGps(gps) {
  if (!gps || typeof gps !== 'object') return null;
  const lat = Number(gps.lat);
  const lng = Number(gps.lng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  return { lat, lng };
}

function sanitizeRecordPatch(patch) {
  if (!patch || typeof patch !== 'object') return { ok: true, patch: {} };

  const next = {};
  if (Object.prototype.hasOwnProperty.call(patch, 'timeInAt')) {
    if (!isValidIsoDateTime(patch.timeInAt)) return { ok: false, reason: 'invalid_time_in' };
    next.timeInAt = String(patch.timeInAt);
  }

  if (Object.prototype.hasOwnProperty.call(patch, 'timeOutAt')) {
    if (patch.timeOutAt == null || patch.timeOutAt === '') {
      next.timeOutAt = null;
    } else if (isValidIsoDateTime(patch.timeOutAt)) {
      next.timeOutAt = String(patch.timeOutAt);
    } else {
      return { ok: false, reason: 'invalid_time_out' };
    }
  }

  if (Object.prototype.hasOwnProperty.call(patch, 'location')) {
    const location = sanitizeLocation(patch.location);
    if (!location) return { ok: false, reason: 'invalid_location' };
    next.location = location;
  }

  if (Object.prototype.hasOwnProperty.call(patch, 'gps')) {
    const gps = sanitizeGps(patch.gps);
    if (!gps) return { ok: false, reason: 'invalid_gps' };
    next.gps = gps;
  }

  return { ok: true, patch: next };
}

async function loadDeletedRecordsRaw() {
  const raw = await storage.get(DELETED_RECORDS_KEY);
  const parsed = safeJsonParse(raw, []);
  return Array.isArray(parsed) ? parsed : [];
}

export async function loadRecords() {
  const raw = await storage.get(RECORDS_KEY);
  const migrated = migrateRecordsIfNeeded(raw);
  if (migrated.didMigrate) await storage.set(RECORDS_KEY, migrated.data);
  return migrated.data;
}

export async function saveRecords(records) {
  const list = Array.isArray(records) ? records : [];
  return storage.set(RECORDS_KEY, list);
}

export async function loadDeletedRecords() {
  const raw = await storage.get(DELETED_RECORDS_KEY);
  const parsed = safeJsonParse(raw, []);
  const list = Array.isArray(parsed) ? parsed : [];
  const pruned = pruneDeletedRecords(list, new Date().toISOString());
  if (pruned.length !== list.length) await storage.set(DELETED_RECORDS_KEY, pruned);
  return pruned;
}

export async function getTodayRecord() {
  const now = new Date();
  const todayKey = getTodayDateKey(now);
  const records = await loadRecords();
  return records.find((r) => r && r.date === todayKey) || null;
}

export async function addTimeIn(location, options) {
  return runExclusive(async () => {
    const now = new Date();
    const nowIso = now.toISOString();
    const todayKey = getTodayDateKey(now);
    const loc = typeof location === 'string' ? location.trim() : '';
    if (!loc) return { ok: false, reason: 'missing_location' };

    // Added on 2026-06-11: optional auto time-out deadline set at time-in.
    const autoTimeOutAt = normalizeAutoDeadline(options?.autoTimeOutAt, nowIso);

    const records = await loadRecords();
    const open = findMostRecentOpenRecord(records, nowIso);
    if (open && open.date !== todayKey) return { ok: false, reason: 'open_record_exists', record: open };
    const existing = records.find((r) => r && r.date === todayKey) || null;
    if (existing && existing.timeInAt) return { ok: false, reason: 'already_time_in' };

    const nextRecord = existing
      ? {
          ...existing,
          timeInAt: nowIso,
          timeOutAt: existing.timeOutAt || null,
          location: {
            in: existing.location?.in || loc,
            out: existing.location?.out || null,
          },
          autoTimeOutAt,
          updatedAt: nowIso,
          schemaVersion: SCHEMA_VERSION,
        }
      : {
          id: generateId(),
          date: todayKey,
          dayOfWeek: formatDayOfWeek(now),
          timeInAt: nowIso,
          timeOutAt: null,
          location: { in: loc, out: null },
          autoTimeOutAt,
          createdAt: nowIso,
          updatedAt: nowIso,
          schemaVersion: SCHEMA_VERSION,
        };

    const nextRecords = existing
      ? records.map((r) => (r && r.date === todayKey ? nextRecord : r))
      : [nextRecord, ...records];

    await saveRecords(nextRecords);

    // Commented on 2026-05-21: previous GPS write was fire-and-forget, so the UI could miss the later GPS update.
    // Promise.resolve()
    //   .then(async () => {
    //     const gps = await getGpsWithTimeout(GPS_TIMEOUT_MS);
    //     if (!gps) return;
    //     await updateRecord(nextRecord.id, { gps });
    //   })
    //   .catch(() => {});
    //
    // return { ok: true, record: nextRecord };

    const gpsUpdate = Promise.resolve()
      .then(async () => {
        const gps = await getGpsWithTimeout(GPS_TIMEOUT_MS);
        if (!gps) return null;
        return updateRecord(nextRecord.id, { gps });
      })
      .catch(() => null);

    return { ok: true, record: nextRecord, gpsUpdate };
  });
}

export async function addTimeOut(location) {
  return runExclusive(async () => {
    const now = new Date();
    const nowIso = now.toISOString();
    const loc = typeof location === 'string' ? location.trim() : '';
    if (!loc) return { ok: false, reason: 'missing_location' };

    const records = await loadRecords();
    const record = findMostRecentOpenRecord(records, nowIso);
    if (!record || !record.timeInAt) return { ok: false, reason: 'missing_time_in' };
    if (record.timeOutAt) return { ok: false, reason: 'already_time_out' };

    const nextRecord = {
      ...record,
      timeOutAt: nowIso,
      location: { in: record.location?.in || loc, out: loc },
      autoTimeOutAt: null,
      updatedAt: nowIso,
      schemaVersion: SCHEMA_VERSION,
    };

    const nextRecords = records.map((r) => (r && r.id === record.id ? nextRecord : r));
    await saveRecords(nextRecords);
    return { ok: true, record: nextRecord };
  });
}

export async function updateRecord(id, patch) {
  return runExclusive(async () => {
    const recordId = id != null ? String(id) : '';
    if (!recordId) return { ok: false, reason: 'missing_id' };

    const nowIso = new Date().toISOString();
    const records = await loadRecords();
    const idx = records.findIndex((r) => r && String(r.id) === recordId);
    if (idx < 0) return { ok: false, reason: 'not_found' };

    const current = records[idx];
    const sanitized = sanitizeRecordPatch(patch);
    if (!sanitized.ok) return sanitized;

    // Commented on 2026-05-21: previous implementation accepted any patch fields directly from callers.
    // const nextRecord = {
    //   ...current,
    //   ...(patch && typeof patch === 'object' ? patch : {}),
    //   updatedAt: nowIso,
    //   isManualEdited: true,
    //   schemaVersion: SCHEMA_VERSION,
    // };

    const nextRecord = {
      ...current,
      ...sanitized.patch,
      updatedAt: nowIso,
      isManualEdited: true,
      schemaVersion: SCHEMA_VERSION,
    };

    const nextRecords = [...records];
    nextRecords[idx] = nextRecord;
    await saveRecords(nextRecords);
    return { ok: true, record: nextRecord };
  });
}

export async function deleteRecord(id) {
  return runExclusive(async () => {
    const recordId = id != null ? String(id) : '';
    if (!recordId) return { ok: false, reason: 'missing_id' };

    const nowIso = new Date().toISOString();
    const records = await loadRecords();
    const target = records.find((r) => r && String(r.id) === recordId) || null;
    if (!target) return { ok: false, reason: 'not_found' };

    const nextRecords = records.filter((r) => !(r && String(r.id) === recordId));
    const deletedRecords = await loadDeletedRecordsRaw();
    const nextDeleted = pruneDeletedRecords(
      [
        ...deletedRecords.filter((r) => !(r && String(r.id) === recordId)),
        { ...target, deletedAt: nowIso },
      ],
      nowIso
    );

    await storage.multiSet([
      [RECORDS_KEY, nextRecords],
      [DELETED_RECORDS_KEY, nextDeleted],
    ]);
    return { ok: true };
  });
}

export async function purgeRecord(id) {
  return runExclusive(async () => {
    const recordId = id != null ? String(id) : '';
    if (!recordId) return { ok: false, reason: 'missing_id' };

    const records = await loadRecords();
    const deletedRecords = await loadDeletedRecordsRaw();
    const existedInRecords = records.some((r) => r && String(r.id) === recordId);
    const existedInDeleted = deletedRecords.some((r) => r && String(r.id) === recordId);
    if (!existedInRecords && !existedInDeleted) return { ok: false, reason: 'not_found' };

    const nextRecords = records.filter((r) => !(r && String(r.id) === recordId));
    const nextDeleted = deletedRecords.filter((r) => !(r && String(r.id) === recordId));

    await storage.multiSet([
      [RECORDS_KEY, nextRecords],
      [DELETED_RECORDS_KEY, nextDeleted],
    ]);

    return { ok: true };
  });
}

export async function restoreRecord(id, options) {
  return runExclusive(async () => {
    const recordId = id != null ? String(id) : '';
    if (!recordId) return { ok: false, reason: 'missing_id' };
    const overwrite = !!options?.overwrite;

    const nowIso = new Date().toISOString();
    const deletedRecords = await loadDeletedRecordsRaw();
    const target = deletedRecords.find((r) => r && String(r.id) === recordId) || null;
    if (!target) return { ok: false, reason: 'not_found' };

    const records = await loadRecords();
    const conflictIdx = records.findIndex((r) => r && r.date === target.date);
    if (conflictIdx >= 0 && !overwrite) return { ok: false, reason: 'date_conflict' };

    const restored = { ...target, updatedAt: nowIso, deletedAt: undefined, schemaVersion: SCHEMA_VERSION };
    const nextRecords =
      conflictIdx >= 0
        ? records.map((r, i) => (i === conflictIdx ? restored : r))
        : [restored, ...records];
    const nextDeleted = pruneDeletedRecords(
      deletedRecords.filter((r) => !(r && String(r.id) === recordId)),
      nowIso
    );

    await storage.multiSet([
      [RECORDS_KEY, nextRecords],
      [DELETED_RECORDS_KEY, nextDeleted],
    ]);
    return { ok: true, record: restored };
  });
}

// Added on 2026-06-11: set or clear the auto time-out deadline for an open record.
export async function setAutoTimeOut(id, autoTimeOutAt) {
  return runExclusive(async () => {
    const recordId = id != null ? String(id) : '';
    if (!recordId) return { ok: false, reason: 'missing_id' };

    const nowIso = new Date().toISOString();
    const records = await loadRecords();
    const idx = records.findIndex((r) => r && String(r.id) === recordId);
    if (idx < 0) return { ok: false, reason: 'not_found' };

    const current = records[idx];
    if (current.timeOutAt) return { ok: false, reason: 'already_time_out' };

    let nextDeadline = null;
    if (autoTimeOutAt != null && autoTimeOutAt !== '') {
      const ms = Date.parse(String(autoTimeOutAt));
      if (!Number.isFinite(ms)) return { ok: false, reason: 'invalid_auto_time_out' };
      nextDeadline = new Date(ms).toISOString();
    }

    const nextRecord = { ...current, autoTimeOutAt: nextDeadline, updatedAt: nowIso, schemaVersion: SCHEMA_VERSION };
    const nextRecords = [...records];
    nextRecords[idx] = nextRecord;
    await saveRecords(nextRecords);
    return { ok: true, record: nextRecord };
  });
}

// Added on 2026-06-11: auto-complete any open record whose deadline has passed.
// Uses the stored deadline as the time-out time and the time-in location.
export async function autoTimeOutDueRecords() {
  return runExclusive(async () => {
    const nowMs = Date.now();
    const records = await loadRecords();
    let changed = false;

    const nextRecords = records.map((r) => {
      if (!r || typeof r !== 'object') return r;
      if (!r.timeInAt || r.timeOutAt) return r;
      if (!r.autoTimeOutAt) return r;
      const deadlineMs = Date.parse(String(r.autoTimeOutAt));
      if (!Number.isFinite(deadlineMs)) return r;
      if (deadlineMs > nowMs) return r;

      const inMs = Date.parse(String(r.timeInAt));
      const outMs = Number.isFinite(inMs) && deadlineMs < inMs ? inMs : deadlineMs;
      const inLoc = r.location?.in || '';
      changed = true;
      return {
        ...r,
        timeOutAt: new Date(outMs).toISOString(),
        location: { in: inLoc, out: r.location?.out || inLoc || null },
        autoTimeOutAt: null,
        isAutoTimeOut: true,
        updatedAt: new Date().toISOString(),
        schemaVersion: SCHEMA_VERSION,
      };
    });

    if (changed) await saveRecords(nextRecords);
    return { ok: true, changed };
  });
}
