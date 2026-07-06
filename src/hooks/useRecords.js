import { useCallback, useEffect, useMemo, useReducer } from 'react';
import * as recordService from '../services/record.service';
import { AUTO_TIMEOUT_CHECK_INTERVAL_MS } from '../constants/config';
import { getTodayDateKey } from '../utils/time.utils';

function reducer(state, action) {
  switch (action.type) {
    case 'LOAD':
      return { ...state, records: action.records, deletedRecords: action.deletedRecords, loading: false };
    case 'SET_TODAY_KEY':
      return { ...state, todayKey: String(action.value || '') };
    case 'SET_BUSY':
      return { ...state, busy: !!action.value };
    case 'ADD':
      return { ...state, records: action.records };
    case 'UPDATE':
      return { ...state, records: action.records };
    case 'DELETE':
      return { ...state, records: action.records, deletedRecords: action.deletedRecords };
    case 'RESTORE':
      return { ...state, records: action.records, deletedRecords: action.deletedRecords };
    default:
      return state;
  }
}

export function useRecords() {
  const [state, dispatch] = useReducer(reducer, {
    records: [],
    deletedRecords: [],
    todayKey: getTodayDateKey(new Date()),
    loading: true,
    busy: false,
  });

  const reload = useCallback(async () => {
    const [records, deletedRecords] = await Promise.all([
      recordService.loadRecords(),
      recordService.loadDeletedRecords(),
    ]);
    dispatch({ type: 'LOAD', records, deletedRecords });
  }, []);

  useEffect(() => {
    reload().catch(() => dispatch({ type: 'LOAD', records: [], deletedRecords: [] }));
  }, [reload]);

  useEffect(() => {
    const now = new Date();
    const nextMidnight = new Date(now);
    nextMidnight.setHours(24, 0, 0, 0);
    const delay = Math.max(0, nextMidnight.getTime() - now.getTime());
    const timer = setTimeout(() => {
      dispatch({ type: 'SET_TODAY_KEY', value: getTodayDateKey(new Date()) });
    }, delay);
    return () => clearTimeout(timer);
  }, [state.todayKey]);

  const openRecord = useMemo(() => {
    let best = null;
    let bestInMs = -Infinity;
    for (const r of state.records) {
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
  }, [state.records]);

  const todayRecord = useMemo(() => {
    return state.records.find((r) => r && r.date === state.todayKey) || null;
  }, [state.records, state.todayKey]);

  const sortedRecords = useMemo(() => {
    const list = Array.isArray(state.records) ? state.records : [];
    const copy = [...list];
    copy.sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
    return copy;
  }, [state.records]);

  const historyRecords = useMemo(() => {
    return sortedRecords.filter((r) => r && r.date !== state.todayKey);
  }, [sortedRecords, state.todayKey]);

  const addTimeIn = useCallback(async (location, options) => {
    dispatch({ type: 'SET_BUSY', value: true });
    try {
      // Commented on 2026-05-21: previous reload happened only before the async GPS update completed.
      // const res = await recordService.addTimeIn(location);
      // await reload();
      // return res;

      const res = await recordService.addTimeIn(location, options);
      await reload();
      if (res?.gpsUpdate && typeof res.gpsUpdate.then === 'function') {
        res.gpsUpdate.then(() => reload()).catch(() => {});
      }
      return res;
    } finally {
      dispatch({ type: 'SET_BUSY', value: false });
    }
  }, [reload]);

  const addTimeOut = useCallback(async (location) => {
    dispatch({ type: 'SET_BUSY', value: true });
    try {
      const res = await recordService.addTimeOut(location);
      await reload();
      return res;
    } finally {
      dispatch({ type: 'SET_BUSY', value: false });
    }
  }, [reload]);

  const updateRecord = useCallback(async (id, patch) => {
    dispatch({ type: 'SET_BUSY', value: true });
    try {
      const res = await recordService.updateRecord(id, patch);
      await reload();
      return res;
    } finally {
      dispatch({ type: 'SET_BUSY', value: false });
    }
  }, [reload]);

  const deleteRecord = useCallback(async (id) => {
    dispatch({ type: 'SET_BUSY', value: true });
    try {
      const res = await recordService.deleteRecord(id);
      await reload();
      return res;
    } finally {
      dispatch({ type: 'SET_BUSY', value: false });
    }
  }, [reload]);

  const restoreRecord = useCallback(async (id, options) => {
    dispatch({ type: 'SET_BUSY', value: true });
    try {
      const res = await recordService.restoreRecord(id, options);
      await reload();
      return res;
    } finally {
      dispatch({ type: 'SET_BUSY', value: false });
    }
  }, [reload]);

  const purgeRecord = useCallback(async (id) => {
    dispatch({ type: 'SET_BUSY', value: true });
    try {
      const res = await recordService.purgeRecord(id);
      await reload();
      return res;
    } finally {
      dispatch({ type: 'SET_BUSY', value: false });
    }
  }, [reload]);

  // Added on 2026-06-11: set or clear the auto time-out deadline for an open record.
  const setAutoTimeOut = useCallback(async (id, autoTimeOutAt) => {
    dispatch({ type: 'SET_BUSY', value: true });
    try {
      const res = await recordService.setAutoTimeOut(id, autoTimeOutAt);
      await reload();
      return res;
    } finally {
      dispatch({ type: 'SET_BUSY', value: false });
    }
  }, [reload]);

  // Added on 2026-06-11: periodically auto-complete open records whose deadline passed.
  useEffect(() => {
    let cancelled = false;
    const check = async () => {
      try {
        const res = await recordService.autoTimeOutDueRecords();
        if (!cancelled && res?.changed) await reload();
      } catch {}
    };
    check();
    const timer = setInterval(check, AUTO_TIMEOUT_CHECK_INTERVAL_MS);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [reload]);

  return {
    records: sortedRecords,
    historyRecords,
    deletedRecords: state.deletedRecords,
    openRecord,
    todayRecord,
    todayKey: state.todayKey,
    loading: state.loading,
    busy: state.busy,
    reload,
    addTimeIn,
    addTimeOut,
    updateRecord,
    deleteRecord,
    purgeRecord,
    restoreRecord,
    setAutoTimeOut,
  };
}
