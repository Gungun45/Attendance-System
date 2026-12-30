export type AttendanceStatus = 'present' | 'absent' | 'pending';

/**
 * Admin-managed geofence contract.
 * Intentionally contains no hardcoded real campus coordinates.
 */
export interface OpenAttendanceSession {
  sessionId: string;
  title: string;
  classId: string;
  className: string;
  classCode: string;
  department: string | null;
  locationId: string;
  locationName: string;
  latitude: number;
  longitude: number;
  radiusMeters: number;
  opensAt: string;
  closesAt: string;
  lateAfterAt: string | null;
  timezone: string;
  alreadyMarked: boolean;
}

export interface CampusGeofenceConfig {
  campusLabel: string;
  latitude: number | null;
  longitude: number | null;
  permittedRadiusMeters: number;
  deadlineTimeLocal: string;
  scheduleName?: string | null;
  scheduleTimezone?: string | null;
  scheduleWindowLabel?: string | null;
  openSessions?: OpenAttendanceSession[];
  isConfigured: boolean;
  isMockConfig: boolean;
}

export interface VerifyLocationRequest {
  studentId: string;
  latitude: number;
  longitude: number;
  locationId?: string | null;
}

export interface VerifyLocationResponse {
  withinGeofence: boolean;
  distanceMeters: number | null;
  permittedRadiusMeters: number;
  campusName?: string | null;
  message: string;
  isMockResponse: boolean;
}

export interface FaceDetectionCheckPayload {
  faceCount: number;
  headCentered: boolean;
  eyesOpenCheckPassed: boolean | null;
}

export interface MarkAttendanceRequest {
  studentId: string;
  locationVerified: boolean;
  faceVerified: boolean;
  livenessVerified?: boolean;
  latitude?: number | null;
  longitude?: number | null;
  sessionId?: string | null;
  captureSessionId?: string;
  detectionSnapshot?: FaceDetectionCheckPayload;
  markedAt: string;
}

export interface AttendanceRecord {
  id: string;
  studentId: string;
  date: string;
  status: AttendanceStatus;
  checkInTime: string | null;
  locationVerified: boolean;
  faceVerified: boolean;
  isLate?: boolean;
  distanceMeters?: number | null;
  className?: string | null;
  notes: string;
  isMockRecord: boolean;
}

export interface AttendanceRepository {
  getActiveConfig?(): Promise<CampusGeofenceConfig>;
  verifyLocation(
    payload: VerifyLocationRequest,
  ): Promise<VerifyLocationResponse>;
  markAttendance(payload: MarkAttendanceRequest): Promise<AttendanceRecord>;
  getHistory(studentId: string): Promise<AttendanceRecord[]>;
}
