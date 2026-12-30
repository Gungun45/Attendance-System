import { SchedulesManager } from '@/components/schedules/SchedulesManager';
import { requireAdminUser } from '@/lib/auth/requireAdmin';
import {
  normalizeTimeHHMM,
  type AttendanceScheduleItem,
  type ScheduleLocationOption,
} from '@/lib/schedules/types';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

interface JoinedScheduleRow {
  id: string;
  name: string;
  location_id: string;
  start_time: string;
  end_time: string;
  working_days: number[];
  timezone: string;
  late_after_minutes: number;
  late_mark_allowed: boolean;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  attendance_locations:
    | { id: string; name: string; is_active: boolean | null }
    | { id: string; name: string; is_active: boolean | null }[]
    | null;
}

export default async function SchedulesPage() {
  await requireAdminUser();
  const supabase = await createSupabaseServerClient();

  const [schedulesRes, locationsRes] = await Promise.all([
    supabase
      .from('attendance_schedules')
      .select(
        'id, name, location_id, start_time, end_time, working_days, timezone, late_after_minutes, late_mark_allowed, is_active, created_at, updated_at, attendance_locations(id, name, is_active)',
      )
      .order('is_active', { ascending: false })
      .order('start_time', { ascending: true }),
    supabase
      .from('attendance_locations')
      .select('id, name, is_active')
      .order('is_active', { ascending: false })
      .order('name', { ascending: true }),
  ]);

  const initialSchedules: AttendanceScheduleItem[] = (
    (schedulesRes.data ?? []) as unknown as JoinedScheduleRow[]
  ).map(row => {
    const loc = Array.isArray(row.attendance_locations)
      ? (row.attendance_locations[0] ?? null)
      : row.attendance_locations;
    return {
      id: row.id,
      name: row.name,
      locationId: row.location_id,
      locationName: loc?.name ?? 'Unknown Location',
      locationActive: Boolean(loc?.is_active),
      startTime: normalizeTimeHHMM(row.start_time),
      endTime: normalizeTimeHHMM(row.end_time),
      workingDays: [...new Set((row.working_days ?? []).map(Number))].sort(
        (a, b) => a - b,
      ),
      timezone: row.timezone,
      lateAfterMinutes: Number(row.late_after_minutes),
      lateMarkAllowed: Boolean(row.late_mark_allowed),
      isActive: Boolean(row.is_active),
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  });

  const locations: ScheduleLocationOption[] = (locationsRes.data ?? []).map(
    loc => ({
      id: loc.id as string,
      name: loc.name as string,
      isActive: Boolean(loc.is_active),
    }),
  );

  const errorMessage =
    schedulesRes.error?.message || locationsRes.error?.message || null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">
          Attendance Schedules
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Configure campus check-in windows, working days, late rules, and
          campus timezones stored in Supabase.
        </p>
      </div>

      {errorMessage ? (
        <div
          role="alert"
          className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          Could not load attendance schedules: {errorMessage}
        </div>
      ) : null}

      <SchedulesManager
        initialSchedules={initialSchedules}
        locations={locations}
      />
    </div>
  );
}
