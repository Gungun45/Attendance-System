/**
 * MMKV storage keys.
 *
 * Security rule: NEVER add keys for raw facial images, camera frames,
 * or sensitive biometric templates/embeddings in standard app storage.
 */
export const STORAGE_KEYS = {
  SESSION: 'auth.session.v1',
  DEMO_ACCOUNTS: 'auth.demo_accounts.v1',
  PASSWORD_RESET_REQUESTS: 'auth.password_reset_requests.v1',
  FACE_REGISTRATION_STATUS: 'face.registration_status.v1',
  FACE_ANALYSIS_HISTORY: 'face.analysis_history.v1',
  ATTENDANCE_HISTORY: 'attendance.history.v1',
  ATTENDANCE_GEOFENCE_CONFIG: 'attendance.geofence_config.v1',
  HAS_SEEN_ONBOARDING: 'app.has_seen_onboarding.v1',
  APP_SETTINGS: 'app.settings.v1',
  SEED_VERSION: 'app.seed_version.v1',
} as const;

export const CURRENT_SEED_VERSION = 1;
