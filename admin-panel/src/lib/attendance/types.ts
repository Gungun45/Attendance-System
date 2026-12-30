import type { AttendanceStatus } from '@/lib/supabase/types';

export interface AttendanceManagementItem {
  id: string;
  studentUuid: string;
  studentName: string;
  studentCode: string;
  department: string | null;
  classId: string | null;
  className: string | null;
  sessionId: string | null;
  attendanceDate: string;
  checkInTime: string | null;
  locationId: string | null;
  locationName: string | null;
  distanceMeters: number | null;
  faceVerified: boolean;
  livenessVerified: boolean;
  isLate: boolean;
  status: AttendanceStatus;
}

export interface StudentOption {
  id: string;
  studentCode: string;
  fullName: string;
  department: string | null;
}

export interface ClassFilterOption {
  id: string;
  name: string;
  code: string;
}

export function escapeCsvCell(value: string | number | boolean | null): string {
  const str = value === null || value === undefined ? '' : String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}
