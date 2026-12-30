import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { ClassDetailManager } from '@/components/classes/ClassDetailManager';
import { requireAdminUser } from '@/lib/auth/requireAdmin';
import type {
  ClassLocationOption,
  ClassSessionRow,
  ClassStudentRow,
} from '@/lib/classes/types';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

interface LocationRpcRow {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  radius_meters: number;
  is_active: boolean;
}

export default async function ClassDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdminUser();
  const { id } = await params;
  const supabase = await createSupabaseServerClient();

  const [classRes, locationsRes, studentsRes, enrolledRes, sessionsRes, attendanceRes] =
    await Promise.all([
      supabase
        .from('classes')
        .select('id, name, code, department, description, location_id, is_active')
        .eq('id', id)
        .maybeSingle(),
      supabase.rpc('get_attendance_locations_with_coords'),
      supabase
        .from('students')
        .select('id, student_id, full_name, email, department, course, is_active')
        .order('full_name', { ascending: true }),
      supabase
        .from('class_students')
        .select('student_id')
        .eq('class_id', id),
      supabase
        .from('attendance_sessions')
        .select(
          'id, title, location_id, opens_at, closes_at, late_after_at, timezone, status, closed_at, attendance_locations(name)',
        )
        .eq('class_id', id)
        .order('opens_at', { ascending: false })
        .limit(50),
      supabase
        .from('attendance_records')
        .select('student_id, session_id, status, is_late')
        .eq('class_id', id),
    ]);

  if (!classRes.data) {
    notFound();
  }

  const allLocations: ClassLocationOption[] = (
    (locationsRes.data ?? []) as LocationRpcRow[]
  ).map(row => ({
    id: row.id,
    name: row.name,
    latitude: Number(row.latitude),
    longitude: Number(row.longitude),
    radiusMeters: Number(row.radius_meters),
    isActive: Boolean(row.is_active),
  }));

  const locId = (classRes.data.location_id as string | null) ?? null;
  const initialLocation = locId
    ? allLocations.find(l => l.id === locId) ?? null
    : null;

  const enrolledSet = new Set(
    (enrolledRes.data ?? []).map(row => row.student_id as string),
  );

  const presentByStudent = new Map<string, number>();
  const presentBySession = new Map<string, number>();
  const lateBySession = new Map<string, number>();

  for (const row of attendanceRes.data ?? []) {
    if (row.status !== 'present') {
      continue;
    }
    const sid = row.student_id as string;
    presentByStudent.set(sid, (presentByStudent.get(sid) ?? 0) + 1);
    const sessId = row.session_id as string | null;
    if (sessId) {
      presentBySession.set(sessId, (presentBySession.get(sessId) ?? 0) + 1);
      if (row.is_late) {
        lateBySession.set(sessId, (lateBySession.get(sessId) ?? 0) + 1);
      }
    }
  }

  const totalSessions = (sessionsRes.data ?? []).length;

  const initialStudents: ClassStudentRow[] = (studentsRes.data ?? []).map(s => ({
    id: s.id as string,
    studentCode: s.student_id as string,
    fullName: s.full_name as string,
    email: s.email as string,
    department: (s.department as string | null) ?? null,
    course: (s.course as string | null) ?? null,
    isActive: s.is_active !== false,
    enrolled: enrolledSet.has(s.id as string),
    presentSessions: presentByStudent.get(s.id as string) ?? 0,
    totalSessions,
  }));

  const initialSessions: ClassSessionRow[] = (sessionsRes.data ?? []).map(s => {
    const loc = Array.isArray(s.attendance_locations)
      ? (s.attendance_locations[0] ?? null)
      : s.attendance_locations;
    const sessId = s.id as string;
    return {
      id: sessId,
      title: s.title as string,
      locationId: s.location_id as string,
      locationName: (loc as { name?: string } | null)?.name ?? 'Class Location',
      opensAt: s.opens_at as string,
      closesAt: s.closes_at as string,
      lateAfterAt: (s.late_after_at as string | null) ?? null,
      timezone: s.timezone as string,
      status: s.status as 'open' | 'closed',
      closedAt: (s.closed_at as string | null) ?? null,
      presentCount: presentBySession.get(sessId) ?? 0,
      lateCount: lateBySession.get(sessId) ?? 0,
    };
  });

  return (
    <div className="space-y-6">
      <Link
        href="/classes"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-[#1664e8]"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Classes
      </Link>

      <div>
        <span className="font-mono text-xs font-bold uppercase tracking-wide text-[#1664e8]">
          {classRes.data.code as string}
          {classRes.data.department ? ` • ${classRes.data.department as string}` : ''}
        </span>
        <h1 className="mt-0.5 text-2xl font-bold text-slate-900">
          {classRes.data.name as string}
        </h1>
        {classRes.data.description ? (
          <p className="mt-1 text-sm text-slate-500">
            {classRes.data.description as string}
          </p>
        ) : null}
      </div>

      <ClassDetailManager
        classId={id}
        className={classRes.data.name as string}
        classCode={classRes.data.code as string}
        initialLocation={initialLocation}
        allLocations={allLocations}
        initialStudents={initialStudents}
        initialSessions={initialSessions}
      />
    </div>
  );
}
