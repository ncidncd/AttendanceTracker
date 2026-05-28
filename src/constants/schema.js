import { SCHEMA_VERSION } from './config';

export function defaultSettingsV2() {
  return {
    reminderEnabled: false,
    reminder: { start: '09:00', end: '18:00' },
    scheduledIds: [],
    schemaVersion: SCHEMA_VERSION,
  };
}

