/**
 * Database types matching the existing Supabase schema in `public`.
 * Biometric `encrypted_embedding` column on `face_profiles` is intentionally
 * omitted from client/UI projections for security.
 */
export type FaceRegistrationStatus =
  | 'not_registered'
  | 'pending_verification'
  | 'registered';

export type AttendanceStatus = 'present' | 'absent';

export interface StudentRecord {
  id: string;
  student_id: string;
  full_name: string;
  email: string;
  phone: string | null;
  department: string | null;
  course: string | null;
  is_active: boolean;
  face_registration_status: FaceRegistrationStatus;
  registration_latitude: number | null;
  registration_longitude: number | null;
  registration_accuracy_meters: number | null;
  created_at: string;
  updated_at: string;
}

export interface FaceProfileSummary {
  id: string;
  student_id: string;
  model_version: string;
  is_active: boolean | null;
  created_at: string;
}

export interface FaceAnalysisHistoryRow {
  id: string;
  student_id: string;
  analysis_type: string;
  result_data: Record<string, unknown>;
  created_at: string;
}

export interface AttendanceLocationRow {
  id: string;
  name: string;
  location: unknown;
  radius_meters: number;
  is_active: boolean | null;
  created_at: string;
}

export interface AttendanceScheduleRow {
  id: string;
  location_id: string;
  name: string;
  start_time: string;
  end_time: string;
  working_days: number[];
  timezone: string;
  late_after_minutes: number;
  late_mark_allowed: boolean;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface AttendanceRecordRow {
  id: string;
  student_id: string;
  class_id: string | null;
  session_id: string | null;
  location_id: string | null;
  schedule_id: string | null;
  attendance_date: string;
  check_in_time: string | null;
  latitude: number | null;
  longitude: number | null;
  distance_meters: number | null;
  face_verified: boolean | null;
  liveness_verified: boolean | null;
  is_late: boolean;
  status: AttendanceStatus;
  created_at: string;
}

export interface ClassRecord {
  id: string;
  name: string;
  code: string;
  department: string | null;
  description: string | null;
  location_id: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface AttendanceSessionRecord {
  id: string;
  class_id: string;
  location_id: string;
  title: string;
  opens_at: string;
  closes_at: string;
  late_after_at: string | null;
  timezone: string;
  status: 'open' | 'closed';
  opened_by: string | null;
  closed_at: string | null;
  created_at: string;
  updated_at: string;
}

export const EXISTING_TABLES = [
  'students',
  'face_profiles',
  'face_analysis_history',
  'attendance_locations',
  'attendance_schedules',
  'attendance_records',
] as const;

export type ExistingTableName = (typeof EXISTING_TABLES)[number];
