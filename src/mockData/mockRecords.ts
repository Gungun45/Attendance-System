import type {
  AttendanceRecord,
  CampusGeofenceConfig,
  FaceAnalysisRecord,
  UpcomingClassItem,
} from '../types';

/**
 * Admin-managed geofence config placeholder.
 * No real campus coordinates are hardcoded and no mock check-in results are seeded.
 */
export const INITIAL_MOCK_GEOFENCE_CONFIG: CampusGeofenceConfig = {
  campusLabel: 'Not configured by admin yet',
  latitude: null,
  longitude: null,
  permittedRadiusMeters: 150,
  deadlineTimeLocal: '09:30',
  isConfigured: false,
  isMockConfig: false,
};

export const MOCK_UPCOMING_CLASSES: UpcomingClassItem[] = [];
export const INITIAL_MOCK_FACE_HISTORY: FaceAnalysisRecord[] = [];
export const INITIAL_MOCK_ATTENDANCE_HISTORY: AttendanceRecord[] = [];
