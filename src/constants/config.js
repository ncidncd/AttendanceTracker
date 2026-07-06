export const SCHEMA_VERSION = 2;
export const RECYCLE_BIN_MAX_AGE_DAYS = 30;
export const GPS_TIMEOUT_MS = 2500;

// Auto time-out (countdown) defaults and bounds.
// Added on 2026-06-11: auto-close an open record if the user forgets to Time-Out.
export const DEFAULT_AUTO_TIMEOUT_MINUTES = 720; // 12h
export const AUTO_TIMEOUT_MIN_MINUTES = 1;
export const AUTO_TIMEOUT_MAX_MINUTES = 24 * 60 - 1; // 23h59m
export const AUTO_TIMEOUT_CHECK_INTERVAL_MS = 15000;

