import { ClassesManager } from '@/components/classes/ClassesManager';
import { requireAdminUser } from '@/lib/auth/requireAdmin';
import type {
  ClassListItem,
  ClassLocationOption,
  OpenSessionSummary,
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

export default async function ClassesPage() {
  await requireAdminUser();
  const supabase = await createSupabaseServerClient();

  const [classesRes, locationsRes, enrollmentsRes, openSessionsRes, attendanceRes] =
    await Promise.all([
      supabase
        .from('classes')
        .select(
          'id, name, code, department, description, location_id, is_active, created_at',
        )
        .order('created_at', { ascending: false }),
      supabase.rpc('get_attendance_locations_with_coords'),
      supabase.from('class_students').select('class_id, student_id'),
      supabase
        .from('attendance_sessions')
        .select(
          'id, class_id, title, opens_at, closes_at, late_after_at, timezone, status',
        )
        .eq('status', 'open')
        .order('closes_at', { ascending: false }),
      supabase
        .from('attendance_records')
        .select('session_id, status')
        .not('session_id', 'is', null)
        .eq('status', 'present'),
    ]);

  const locations: ClassLocationOption[] = (
    (locationsRes.data ?? []) as LocationRpcRow[]
  ).map(row => ({
    id: row.id,
    name: row.name,
    latitude: Number(row.latitude),
    longitude: Number(row.longitude),
    radiusMeters: Number(row.radius_meters),
    isActive: Boolean(row.is_active),
  }));

  const locationMap = new Map(locations.map(l => [l.id, l]));

  const enrollmentCount = new Map<string, number>();
  for (const row of enrollmentsRes.data ?? []) {
    const cid = row.class_id as string;
    enrollmentCount.set(cid, (enrollmentCount.get(cid) ?? 0) + 1);
  }

  const presentBySession = new Map<string, number>();
  for (const row of attendanceRes.data ?? []) {
    const sid = row.session_id as string;
    presentBySession.set(sid, (presentBySession.get(sid) ?? 0) + 1);
  }

  const sessionByClass = new Map<string, OpenSessionSummary>();
  const nowMs = Date.now();
  for (const s of openSessionsRes.data ?? []) {
    const cid = s.class_id as string;
    const closesMs = new Date(s.closes_at as string).getTime();
    if (closesMs < nowMs || sessionByClass.has(cid)) {
      continue;
    }
    sessionByClass.set(cid, {
      id: s.id as string,
      title: s.title as string,
      opensAt: s.opens_at as string,
      closesAt: s.closes_at as string,
      lateAfterAt: (s.late_after_at as string | null) ?? null,
      timezone: s.timezone as string,
      status: s.status as 'open' | 'closed',
      presentCount: presentBySession.get(s.id as string) ?? 0,
    });
  }

  const initialClasses: ClassListItem[] = (classesRes.data ?? []).map(row => {
    const locId = (row.location_id as string | null) ?? null;
    const loc = locId ? locationMap.get(locId) ?? null : null;
    return {
      id: row.id as string,
      name: row.name as string,
      code: row.code as string,
      department: (row.department as string | null) ?? null,
      description: (row.description as string | null) ?? null,
      locationId: locId,
      locationName: loc?.name ?? null,
      locationLat: loc?.latitude ?? null,
      locationLng: loc?.longitude ?? null,
      locationRadiusMeters: loc?.radiusMeters ?? null,
      isActive: row.is_active !== false,
      enrolledCount: enrollmentCount.get(row.id as string) ?? 0,
      activeSession: sessionByClass.get(row.id as string) ?? null,
      createdAt: row.created_at as string,
    };
  });

  const errorMessage =
    classesRes.error?.message ||
    locationsRes.error?.message ||
    enrollmentsRes.error?.message ||
    null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">
          Classes &amp; Live Attendance Windows
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Organize students into classes, set a classroom geolocation per class,
          and open attendance only for a specific time window.
        </p>
      </div>

      {errorMessage ? (
        <div
          role="alert"
          className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          Could not load classes: {errorMessage}
        </div>
      ) : null}

      <ClassesManager initialClasses={initialClasses} locations={locations} />
    </div>
  );
}
