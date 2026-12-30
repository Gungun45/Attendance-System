import { createSupabaseServerClient } from '@/lib/supabase/server';
import type {
  AttendanceStatus,
  FaceRegistrationStatus,
} from '@/lib/supabase/types';

export interface RecentAttendanceItem {
  id: string;
  studentUuid: string;
  studentName: string;
  studentCode: string;
  department: string | null;
  attendanceDate: string;
  checkInTime: string | null;
  faceVerified: boolean;
  locationVerified: boolean;
  status: AttendanceStatus;
}

export interface RecentStudentItem {
  id: string;
  studentCode: string;
  fullName: string;
  email: string;
  department: string | null;
  course: string | null;
  faceRegistrationStatus: FaceRegistrationStatus;
  createdAt: string;
}

export interface DailyAttendanceBucket {
  dateKey: string;
  label: string;
  presentCount: number;
  absentCount: number;
}

export interface DashboardSnapshot {
  todayDateKey: string;
  totalStudents: number;
  presentToday: number;
  absentToday: number;
  attendancePercentage: number;
  activeGeofences: number;
  activeSchedules: number;
  totalClasses: number;
  liveOpenSessions: number;
  totalFaceScans: number;
  pendingFaceApprovals: number;
  recentAttendance: RecentAttendanceItem[];
  recentStudents: RecentStudentItem[];
  weeklyTrend: DailyAttendanceBucket[];
  generatedAt: string;
  error: string | null;
}

function formatLocalDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

interface JoinedAttendanceRow {
  id: string;
  student_id: string;
  location_id: string | null;
  attendance_date: string;
  check_in_time: string | null;
  face_verified: boolean | null;
  status: AttendanceStatus;
  students:
    | {
        full_name: string;
        student_id: string;
        department: string | null;
      }
    | {
        full_name: string;
        student_id: string;
        department: string | null;
      }[]
    | null;
}

export async function getDashboardData(): Promise<DashboardSnapshot> {
  const now = new Date();
  const todayDateKey = formatLocalDateKey(now);

  const sevenDaysAgo = new Date(now);
  sevenDaysAgo.setDate(now.getDate() - 6);
  const sevenDaysAgoKey = formatLocalDateKey(sevenDaysAgo);

  const supabase = await createSupabaseServerClient();

  const [
    totalStudentsRes,
    todayRecordsRes,
    recentAttendanceRes,
    recentStudentsRes,
    weeklyRecordsRes,
    geofencesRes,
    schedulesRes,
    classesRes,
    openSessionsRes,
    faceScansRes,
    pendingFacesRes,
  ] = await Promise.all([
    supabase.from('students').select('id', { count: 'exact', head: true }),
    supabase
      .from('attendance_records')
      .select('status')
      .eq('attendance_date', todayDateKey),
    supabase
      .from('attendance_records')
      .select(
        'id, student_id, location_id, attendance_date, check_in_time, face_verified, status, students(full_name, student_id, department)',
      )
      .order('attendance_date', { ascending: false })
      .order('created_at', { ascending: false })
      .limit(8),
    supabase
      .from('students')
      .select(
        'id, student_id, full_name, email, department, course, face_registration_status, created_at',
      )
      .order('created_at', { ascending: false })
      .limit(8),
    supabase
      .from('attendance_records')
      .select('attendance_date, status')
      .gte('attendance_date', sevenDaysAgoKey)
      .lte('attendance_date', todayDateKey),
    supabase
      .from('attendance_locations')
      .select('id', { count: 'exact', head: true })
      .eq('is_active', true),
    supabase
      .from('attendance_schedules')
      .select('id', { count: 'exact', head: true })
      .eq('is_active', true),
    supabase
      .from('classes')
      .select('id', { count: 'exact', head: true }),
    supabase
      .from('attendance_sessions')
      .select('id', { count: 'exact', head: true })
      .eq('status', 'open')
      .lte('opens_at', now.toISOString())
      .gte('closes_at', now.toISOString()),
    supabase
      .from('face_analysis_history')
      .select('id', { count: 'exact', head: true }),
    supabase
      .from('students')
      .select('id', { count: 'exact', head: true })
      .eq('face_registration_status', 'pending_verification'),
  ]);

  const firstError =
    totalStudentsRes.error?.message ||
    todayRecordsRes.error?.message ||
    recentAttendanceRes.error?.message ||
    recentStudentsRes.error?.message ||
    weeklyRecordsRes.error?.message ||
    null;

  const totalStudents = totalStudentsRes.count ?? 0;
  const todayRows = todayRecordsRes.data ?? [];
  const presentToday = todayRows.filter(row => row.status === 'present').length;
  const explicitAbsentToday = todayRows.filter(
    row => row.status === 'absent',
  ).length;
  const absentToday = Math.max(
    explicitAbsentToday,
    Math.max(0, totalStudents - presentToday),
  );
  const attendancePercentage =
    totalStudents > 0
      ? Math.round((presentToday / totalStudents) * 1000) / 10
      : 0;

  const recentAttendance: RecentAttendanceItem[] = (
    (recentAttendanceRes.data ?? []) as unknown as JoinedAttendanceRow[]
  ).map(row => {
    const joined = Array.isArray(row.students)
      ? row.students[0] ?? null
      : row.students;
    return {
      id: row.id,
      studentUuid: row.student_id,
      studentName: joined?.full_name ?? 'Unknown Student',
      studentCode: joined?.student_id ?? '—',
      department: joined?.department ?? null,
      attendanceDate: row.attendance_date,
      checkInTime: row.check_in_time,
      faceVerified: Boolean(row.face_verified),
      locationVerified: Boolean(row.location_id),
      status: row.status,
    };
  });

  const recentStudents: RecentStudentItem[] = (
    recentStudentsRes.data ?? []
  ).map(row => ({
    id: row.id as string,
    studentCode: row.student_id as string,
    fullName: row.full_name as string,
    email: row.email as string,
    department: (row.department as string | null) ?? null,
    course: (row.course as string | null) ?? null,
    faceRegistrationStatus:
      (row.face_registration_status as FaceRegistrationStatus) ??
      'not_registered',
    createdAt: row.created_at as string,
  }));

  // Build real 7-day trend buckets (zero fake data — only actual DB rows)
  const bucketMap = new Map<string, DailyAttendanceBucket>();
  const weeklyTrend: DailyAttendanceBucket[] = [];

  for (let offset = 6; offset >= 0; offset -= 1) {
    const d = new Date(now);
    d.setDate(now.getDate() - offset);
    const key = formatLocalDateKey(d);
    const bucket: DailyAttendanceBucket = {
      dateKey: key,
      label: d.toLocaleDateString('en-US', { weekday: 'short' }),
      presentCount: 0,
      absentCount: 0,
    };
    bucketMap.set(key, bucket);
    weeklyTrend.push(bucket);
  }

  for (const row of weeklyRecordsRes.data ?? []) {
    const bucket = bucketMap.get(row.attendance_date as string);
    if (!bucket) {
      continue;
    }
    if (row.status === 'present') {
      bucket.presentCount += 1;
    } else if (row.status === 'absent') {
      bucket.absentCount += 1;
    }
  }

  return {
    todayDateKey,
    totalStudents,
    presentToday,
    absentToday,
    attendancePercentage,
    activeGeofences: geofencesRes.count ?? 0,
    activeSchedules: schedulesRes.count ?? 0,
    totalClasses: classesRes.count ?? 0,
    liveOpenSessions: openSessionsRes.count ?? 0,
    totalFaceScans: faceScansRes.count ?? 0,
    pendingFaceApprovals: pendingFacesRes.count ?? 0,
    recentAttendance,
    recentStudents,
    weeklyTrend,
    generatedAt: now.toISOString(),
    error: firstError,
  };
}
