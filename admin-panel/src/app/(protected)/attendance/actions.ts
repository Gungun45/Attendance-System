'use server';

import { revalidatePath } from 'next/cache';
import { requireAdminUser } from '@/lib/auth/requireAdmin';
import type { AttendanceManagementItem } from '@/lib/attendance/types';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import type { AttendanceStatus } from '@/lib/supabase/types';

export interface ActionResult<T = void> {
  ok: boolean;
  data?: T;
  error?: string;
}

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

export async function adminUpsertAttendanceAction(input: {
  recordId?: string | null;
  studentUuid: string;
  classId?: string | null;
  attendanceDate: string;
  status: AttendanceStatus;
}): Promise<ActionResult<AttendanceManagementItem>> {
  await requireAdminUser();

  if (!input.studentUuid.trim()) {
    return { ok: false, error: 'Select a student.' };
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.attendanceDate)) {
    return { ok: false, error: 'Enter a valid date (YYYY-MM-DD).' };
  }
  if (input.status !== 'present' && input.status !== 'absent') {
    return { ok: false, error: 'Invalid attendance status.' };
  }

  const supabase = await createSupabaseServerClient();
  const selectCols =
    'id, student_id, class_id, session_id, location_id, attendance_date, check_in_time, distance_meters, face_verified, liveness_verified, is_late, status, students(full_name, student_id, department), attendance_locations(name), classes(name, code)';

  const classId = input.classId?.trim() || null;
  const statusUpdate = {
    status: input.status,
    check_in_time:
      input.status === 'present' ? new Date().toISOString() : null,
    is_late: false,
  };

  let targetId: string | null = input.recordId ?? null;
  if (!targetId) {
    let lookup = supabase
      .from('attendance_records')
      .select('id')
      .eq('student_id', input.studentUuid)
      .eq('attendance_date', input.attendanceDate)
      .is('session_id', null);

    lookup = classId
      ? lookup.eq('class_id', classId)
      : lookup.is('class_id', null);

    const { data: existing } = await lookup.maybeSingle();
    targetId = (existing?.id as string | undefined) ?? null;
  }

  const { data, error } = targetId
    ? await supabase
        .from('attendance_records')
        .update(statusUpdate)
        .eq('id', targetId)
        .select(selectCols)
        .single()
    : await supabase
        .from('attendance_records')
        .insert({
          student_id: input.studentUuid,
          class_id: classId,
          attendance_date: input.attendanceDate,
          ...statusUpdate,
        })
        .select(selectCols)
        .single();

  if (error || !data) {
    return {
      ok: false,
      error: error?.message || 'Could not update attendance record.',
    };
  }

  const row = data as unknown as JoinedAttendanceRow;
  const student = Array.isArray(row.students)
    ? (row.students[0] ?? null)
    : row.students;
  const loc = Array.isArray(row.attendance_locations)
    ? (row.attendance_locations[0] ?? null)
    : row.attendance_locations;
  const cls = Array.isArray(row.classes)
    ? (row.classes[0] ?? null)
    : row.classes;

  revalidatePath('/attendance');
  revalidatePath('/dashboard');
  revalidatePath(`/students/${row.student_id}`);
  if (row.class_id) {
    revalidatePath(`/classes/${row.class_id}`);
  }

  return {
    ok: true,
    data: {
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
    },
  };
}
