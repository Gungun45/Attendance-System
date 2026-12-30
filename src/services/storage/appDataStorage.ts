import { CURRENT_SEED_VERSION, STORAGE_KEYS } from '../../constants';
import {
  INITIAL_DEMO_ACCOUNTS,
  INITIAL_MOCK_ATTENDANCE_HISTORY,
  INITIAL_MOCK_FACE_HISTORY,
  INITIAL_MOCK_GEOFENCE_CONFIG,
  type StoredDemoAccount,
} from '../../mockData';
import type {
  AppSettings,
  AttendanceRecord,
  AuthSession,
  CampusGeofenceConfig,
  FaceAnalysisRecord,
  FaceRegistrationMetadata,
  StoredPasswordResetRequest,
  StudentProfile,
} from '../../types';
import { normalizeEmail, normalizeStudentId } from '../../utils';
import { mmkvStorage } from './mmkvStorage';

/**
 * High-level local storage facade for non-biometric app state.
 * Raw facial images and biometric templates must never be written here.
 */
export const appDataStorage = {
  seedDemoDataIfNeeded(): void {
    const seedVersion = mmkvStorage.getNumber(STORAGE_KEYS.SEED_VERSION);
    if (seedVersion === CURRENT_SEED_VERSION) {
      return;
    }

    if (!mmkvStorage.contains(STORAGE_KEYS.DEMO_ACCOUNTS)) {
      mmkvStorage.setObject(STORAGE_KEYS.DEMO_ACCOUNTS, INITIAL_DEMO_ACCOUNTS);
    }

    if (!mmkvStorage.contains(STORAGE_KEYS.FACE_REGISTRATION_STATUS)) {
      const initialStatuses: Record<string, FaceRegistrationMetadata> = {};
      INITIAL_DEMO_ACCOUNTS.forEach(({ student }) => {
        initialStatuses[student.studentId] = {
          studentId: student.studentId,
          status: student.faceRegistrationStatus,
          registeredAt: null,
          lastUpdatedAt: student.updatedAt,
          isMockState: true,
        };
      });
      mmkvStorage.setObject(
        STORAGE_KEYS.FACE_REGISTRATION_STATUS,
        initialStatuses,
      );
    }

    if (!mmkvStorage.contains(STORAGE_KEYS.FACE_ANALYSIS_HISTORY)) {
      mmkvStorage.setObject(
        STORAGE_KEYS.FACE_ANALYSIS_HISTORY,
        INITIAL_MOCK_FACE_HISTORY,
      );
    }

    if (!mmkvStorage.contains(STORAGE_KEYS.ATTENDANCE_HISTORY)) {
      mmkvStorage.setObject(
        STORAGE_KEYS.ATTENDANCE_HISTORY,
        INITIAL_MOCK_ATTENDANCE_HISTORY,
      );
    }

    if (!mmkvStorage.contains(STORAGE_KEYS.ATTENDANCE_GEOFENCE_CONFIG)) {
      mmkvStorage.setObject(
        STORAGE_KEYS.ATTENDANCE_GEOFENCE_CONFIG,
        INITIAL_MOCK_GEOFENCE_CONFIG,
      );
    }

    mmkvStorage.setNumber(STORAGE_KEYS.SEED_VERSION, CURRENT_SEED_VERSION);
  },

  // --- Session ---
  getSession(): AuthSession | null {
    return mmkvStorage.getObject<AuthSession>(STORAGE_KEYS.SESSION);
  },

  saveSession(session: AuthSession): void {
    mmkvStorage.setObject(STORAGE_KEYS.SESSION, session);
  },

  clearSession(): void {
    mmkvStorage.remove(STORAGE_KEYS.SESSION);
  },

  // --- Student accounts (mock auth) ---
  getDemoAccounts(): StoredDemoAccount[] {
    return (
      mmkvStorage.getObject<StoredDemoAccount[]>(STORAGE_KEYS.DEMO_ACCOUNTS) ??
      []
    );
  },

  saveDemoAccounts(accounts: StoredDemoAccount[]): void {
    mmkvStorage.setObject(STORAGE_KEYS.DEMO_ACCOUNTS, accounts);
  },

  findAccountByEmail(email: string): StoredDemoAccount | null {
    const normalized = normalizeEmail(email);
    return (
      this.getDemoAccounts().find(
        account => normalizeEmail(account.student.email) === normalized,
      ) ?? null
    );
  },

  findAccountByStudentId(studentId: string): StoredDemoAccount | null {
    const normalized = normalizeStudentId(studentId);
    return (
      this.getDemoAccounts().find(
        account => normalizeStudentId(account.student.studentId) === normalized,
      ) ?? null
    );
  },

  addDemoAccount(account: StoredDemoAccount): void {
    const accounts = this.getDemoAccounts();
    this.saveDemoAccounts([...accounts, account]);
  },

  updateStudentProfile(updated: StudentProfile): void {
    const accounts = this.getDemoAccounts().map(account =>
      account.student.studentId === updated.studentId
        ? { ...account, student: updated }
        : account,
    );
    this.saveDemoAccounts(accounts);
  },

  // --- Password reset request log (mock only) ---
  getPasswordResetRequests(): StoredPasswordResetRequest[] {
    return (
      mmkvStorage.getObject<StoredPasswordResetRequest[]>(
        STORAGE_KEYS.PASSWORD_RESET_REQUESTS,
      ) ?? []
    );
  },

  recordPasswordResetRequest(entry: StoredPasswordResetRequest): void {
    const existing = this.getPasswordResetRequests();
    mmkvStorage.setObject(STORAGE_KEYS.PASSWORD_RESET_REQUESTS, [
      entry,
      ...existing.slice(0, 19),
    ]);
  },

  // --- Face registration metadata ---
  getFaceRegistrationMap(): Record<string, FaceRegistrationMetadata> {
    return (
      mmkvStorage.getObject<Record<string, FaceRegistrationMetadata>>(
        STORAGE_KEYS.FACE_REGISTRATION_STATUS,
      ) ?? {}
    );
  },

  getFaceRegistrationStatus(studentId: string): FaceRegistrationMetadata | null {
    return this.getFaceRegistrationMap()[studentId] ?? null;
  },

  saveFaceRegistrationStatus(metadata: FaceRegistrationMetadata): void {
    const map = this.getFaceRegistrationMap();
    map[metadata.studentId] = metadata;
    mmkvStorage.setObject(STORAGE_KEYS.FACE_REGISTRATION_STATUS, map);
  },

  // --- Face analysis history (mock non-biometric summaries) ---
  getFaceAnalysisHistory(studentId?: string): FaceAnalysisRecord[] {
    const all =
      mmkvStorage.getObject<FaceAnalysisRecord[]>(
        STORAGE_KEYS.FACE_ANALYSIS_HISTORY,
      ) ?? [];
    if (!studentId) {
      return all;
    }
    return all.filter(item => item.studentId === studentId);
  },

  saveFaceAnalysisHistory(records: FaceAnalysisRecord[]): void {
    mmkvStorage.setObject(STORAGE_KEYS.FACE_ANALYSIS_HISTORY, records);
  },

  // --- Attendance history & geofence config ---
  getAttendanceHistory(studentId?: string): AttendanceRecord[] {
    const all =
      mmkvStorage.getObject<AttendanceRecord[]>(
        STORAGE_KEYS.ATTENDANCE_HISTORY,
      ) ?? [];
    if (!studentId) {
      return all;
    }
    return all.filter(item => item.studentId === studentId);
  },

  saveAttendanceHistory(records: AttendanceRecord[]): void {
    mmkvStorage.setObject(STORAGE_KEYS.ATTENDANCE_HISTORY, records);
  },

  getGeofenceConfig(): CampusGeofenceConfig {
    return (
      mmkvStorage.getObject<CampusGeofenceConfig>(
        STORAGE_KEYS.ATTENDANCE_GEOFENCE_CONFIG,
      ) ?? INITIAL_MOCK_GEOFENCE_CONFIG
    );
  },

  saveGeofenceConfig(config: CampusGeofenceConfig): void {
    mmkvStorage.setObject(STORAGE_KEYS.ATTENDANCE_GEOFENCE_CONFIG, config);
  },

  // --- Onboarding & settings ---
  hasSeenOnboarding(): boolean {
    return mmkvStorage.getBoolean(STORAGE_KEYS.HAS_SEEN_ONBOARDING) ?? false;
  },

  setHasSeenOnboarding(seen: boolean): void {
    mmkvStorage.setBoolean(STORAGE_KEYS.HAS_SEEN_ONBOARDING, seen);
  },

  getSettings(): AppSettings {
    return (
      mmkvStorage.getObject<AppSettings>(STORAGE_KEYS.APP_SETTINGS) ?? {
        notificationsEnabled: true,
        locationAccessEnabled: true,
        themeMode: 'light',
      }
    );
  },

  saveSettings(settings: AppSettings): void {
    mmkvStorage.setObject(STORAGE_KEYS.APP_SETTINGS, settings);
  },
};
