import { DEFAULT_AUTO_TIMEOUT_MINUTES, SCHEMA_VERSION } from './config';

export function defaultSettingsV2() {
  return {
    reminderEnabled: false,
    reminder: { start: '09:00', end: '18:00' },
    scheduledIds: [],
    // Added on 2026-06-11: auto time-out countdown configuration.
    // Updated on 2026-06-15: default to disabled so the page starts with "Enable auto" (manual confirmation).
    autoTimeOut: { enabled: false, durationMinutes: DEFAULT_AUTO_TIMEOUT_MINUTES },
    schemaVersion: SCHEMA_VERSION,
  };
}

