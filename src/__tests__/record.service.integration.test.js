import AsyncStorage from '@react-native-async-storage/async-storage';
import { RECORDS_KEY, DELETED_RECORDS_KEY } from '../constants/storageKeys';
import * as recordService from '../services/record.service';

function readJson(key) {
  const raw = AsyncStorage.__store.get(key);
  return raw ? JSON.parse(raw) : null;
}

describe('record service integration', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    jest.useRealTimers();
  });

  test('creates time-in with auto deadline, manual time-out clears countdown', async () => {
    const baseMs = Date.parse('2026-06-15T08:00:00.000Z');
    jest.spyOn(Date, 'now').mockReturnValue(baseMs);
    jest.useFakeTimers().setSystemTime(baseMs);

    const deadline = new Date(baseMs + 60 * 60 * 1000).toISOString();
    const timeIn = await recordService.addTimeIn('WFH', { autoTimeOutAt: deadline });

    expect(timeIn.ok).toBe(true);
    expect(timeIn.record.location.in).toBe('WFH');
    expect(timeIn.record.timeOutAt).toBeNull();
    expect(timeIn.record.autoTimeOutAt).toBe(deadline);

    jest.setSystemTime(baseMs + 30 * 60 * 1000);
    const timeOut = await recordService.addTimeOut('Office');

    expect(timeOut.ok).toBe(true);
    expect(timeOut.record.location.out).toBe('Office');
    expect(timeOut.record.autoTimeOutAt).toBeNull();
  });

  test('autoTimeOutDueRecords closes an expired open record at the saved deadline', async () => {
    const baseMs = Date.parse('2026-06-15T08:00:00.000Z');
    jest.spyOn(Date, 'now').mockReturnValue(baseMs);
    jest.useFakeTimers().setSystemTime(baseMs);

    const deadline = new Date(baseMs + 45 * 60 * 1000).toISOString();
    await recordService.addTimeIn('RLIC', { autoTimeOutAt: deadline });

    jest.setSystemTime(baseMs + 46 * 60 * 1000);
    const result = await recordService.autoTimeOutDueRecords();
    const records = readJson(RECORDS_KEY);

    expect(result).toEqual({ ok: true, changed: true });
    expect(records).toHaveLength(1);
    expect(records[0].timeOutAt).toBe(deadline);
    expect(records[0].location.out).toBe('RLIC');
    expect(records[0].autoTimeOutAt).toBeNull();
    expect(records[0].isAutoTimeOut).toBe(true);
  });

  test('deleting today record allows a new time-in for the same day', async () => {
    const baseMs = Date.parse('2026-06-15T08:00:00.000Z');
    jest.spyOn(Date, 'now').mockReturnValue(baseMs);
    jest.useFakeTimers().setSystemTime(baseMs);

    const first = await recordService.addTimeIn('WFH');
    expect(first.ok).toBe(true);

    const deleted = await recordService.deleteRecord(first.record.id);
    expect(deleted.ok).toBe(true);

    const second = await recordService.addTimeIn('Office');
    expect(second.ok).toBe(true);
    expect(second.record.id).not.toBe(first.record.id);
    expect(second.record.location.in).toBe('Office');

    const records = readJson(RECORDS_KEY);
    const deletedRecords = readJson(DELETED_RECORDS_KEY);
    expect(records).toHaveLength(1);
    expect(deletedRecords).toHaveLength(1);
  });
});
