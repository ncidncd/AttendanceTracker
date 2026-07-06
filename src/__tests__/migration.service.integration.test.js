import { DEFAULT_AUTO_TIMEOUT_MINUTES, SCHEMA_VERSION } from '../constants/config';
import { migrateSettingsIfNeeded } from '../services/migration.service';

describe('settings migration integration', () => {
  test('adds default auto time-out settings to legacy settings', () => {
    const legacy = JSON.stringify({
      reminderEnabled: true,
      startReminderTime: '08:30',
      endReminderTime: '17:45',
      scheduledNotificationIds: ['a', 'b'],
    });

    const migrated = migrateSettingsIfNeeded(legacy);

    expect(migrated.didMigrate).toBe(true);
    expect(migrated.data).toEqual({
      reminderEnabled: true,
      reminder: { start: '08:30', end: '17:45' },
      scheduledIds: ['a', 'b'],
      autoTimeOut: { enabled: false, durationMinutes: DEFAULT_AUTO_TIMEOUT_MINUTES },
      schemaVersion: SCHEMA_VERSION,
    });
  });

  test('normalizes existing auto time-out settings', () => {
    const raw = JSON.stringify({
      schemaVersion: SCHEMA_VERSION,
      reminderEnabled: false,
      reminder: { start: '09:00', end: '18:00' },
      scheduledIds: [],
      autoTimeOut: { enabled: false, durationMinutes: 99999 },
    });

    const migrated = migrateSettingsIfNeeded(raw);

    expect(migrated.didMigrate).toBe(false);
    expect(migrated.data.autoTimeOut).toEqual({ enabled: false, durationMinutes: 1439 });
  });
});
