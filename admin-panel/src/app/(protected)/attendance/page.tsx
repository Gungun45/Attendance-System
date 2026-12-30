import { AttendanceManager } from '@/components/attendance/AttendanceManager';
import { requireAdminUser } from '@/lib/auth/requireAdmin';
import type {
  AttendanceManagementItem,
  ClassFilterOption,
  StudentOption,
} from '@/lib/attendance/types';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import type { AttendanceStatus } from '@/lib/supabase/types';

export const dynamic = 'force-dynamic';

interface JoinedAttendanceRow {
  id: string;
  student_id: string;
  class_id: string | null;
  session_id: string | null;
  location_id: string | null;
  attendance_date: string;
  check_in_time: string | null;
  distance_meters: number | null;
  face_verified: boolean | null;
  liveness_verified: boolean | null;
  is_late: boolean | null;
  status: AttendanceStatus;
  students:
    | { full_name: string; student_id: string; department: string | null }
    | { full_name: string; student_id: string; department: string | null }[]
    | null;
  attendance_locations: { name: string } | { name: string }[] | null;
  classes: { name: string; code: string } | { name: string; code: string }[] | null;
}

function getTodayKey(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

export default async function AttendancePage({
  searchParams,
}: {
  searchParams: Promise<{ class?: string; session?: string }>;
}) {
  await requireAdminUser();
  const params = await searchParams;
  const supabase = await createSupabaseServerClient();

  const [recordsRes, studentsRes, classesRes] = await Promise.all([
    supabase
      .from('attendance_records')
      .select(
        'id, student_id, class_id, session_id, location_id, attendance_date, check_in_time, distance_meters, face_verified, liveness_verified, is_late, status, students(full_name, student_id, department), attendance_locations(name), classes(name, code)',
      )
      .order('attendance_date', { ascending: false })
      .order('created_at', { ascending: false })
      .limit(500),
    supabase
      .from('students')
      .select('id, student_id, full_name, department')
      .order('full_name', { ascending: true }),
    supabase
      .from('classes')
      .select('id, name, code')
      .order('code', { ascending: true }),
  ]);

  const initialRecords: AttendanceManagementItem[] = (
    (recordsRes.data ?? []) as unknown as JoinedAttendanceRow[]
  ).map(row => {
    const student = Array.isArray(row.students)
      ? (row.students[0] ?? null)
      : row.students;
    const loc = Array.isArray(row.attendance_locations)
      ? (row.attendance_locations[0] ?? null)
      : row.attendance_locations;
    const cls = Array.isArray(row.classes)
      ? (row.classes[0] ?? null)
      : row.classes;
    return {
      id: row.id,
      studentUuid: row.student_id,
      studentName: student?.full_name ?? 'Unknown Student',
      studentCode: student?.student_id ?? '—',
      department: student?.department ?? null,
      classId: row.class_id,
      className: cls ? `${cls.code} — ${cls.name}` : null,
      sessionId: row.session_id,
      attendanceDate: row.attendance_date,
      checkInTime: row.check_in_time,
      locationId: row.location_id,
      locationName: loc?.name ?? null,
      distanceMeters:
        row.distance_meters !== null ? Number(row.distance_meters) : null,
      faceVerified: Boolean(row.face_verified),
      livenessVerified: Boolean(row.liveness_verified),
      isLate: Boolean(row.is_late),
      status: row.status,
    };
  });

  const students: StudentOption[] = (studentsRes.data ?? []).map(s => ({
    id: s.id as string,
    studentCode: s.student_id as string,
    fullName: s.full_name as string,
    department: (s.department as string | null) ?? null,
  }));

  const classes: ClassFilterOption[] = (classesRes.data ?? []).map(c => ({
    id: c.id as string,
    name: c.name as string,
    code: c.code as string,
  }));

  const errorMessage =
    recordsRes.error?.message ||
    studentsRes.error?.message ||
    classesRes.error?.message ||
    null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">
          Attendance Management &amp; Reports
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Review server-verified check-ins by class, date, or department, export
          CSV reports, and manage authorized admin overrides.
        </p>
      </div>

      {errorMessage ? (
        <div
          role="alert"
          className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          Could not load attendance records: {errorMessage}
        </div>
      ) : null}

      <AttendanceManager
        initialRecords={initialRecords}
        students={students}
        classes={classes}
        initialClassId={params.class ?? 'all'}
        initialSessionId={params.session ?? ''}
        todayDateKey={getTodayKey()}
      />
    </div>
  );
}
