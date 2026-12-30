'use server';

import { revalidatePath } from 'next/cache';
import { requireAdminUser } from '@/lib/auth/requireAdmin';
import {
  isValidIanaTimezone,
  normalizeTimeHHMM,
  timeToMinutes,
  type AttendanceScheduleItem,
} from '@/lib/schedules/types';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export interface SaveScheduleInput {
  id: string | null;
  name: string;
  locationId: string;
  startTime: string;
  endTime: string;
  workingDays: number[];
  timezone: string;
  lateAfterMinutes: number;
  lateMarkAllowed: boolean;
  isActive: boolean;
}

export interface ActionResult<T = void> {
  ok: boolean;
  data?: T;
  error?: string;
}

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

function mapScheduleRow(row: JoinedScheduleRow): AttendanceScheduleItem {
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
}

export async function saveScheduleAction(
  input: SaveScheduleInput,
): Promise<ActionResult<AttendanceScheduleItem>> {
  await requireAdminUser();

  const name = input.name.trim();
  if (!name) {
    return { ok: false, error: 'Schedule name is required.' };
  }

  const locationId = input.locationId.trim();
  if (!locationId) {
    return { ok: false, error: 'Please select a campus location.' };
  }

  const startMinutes = timeToMinutes(input.startTime);
  const endMinutes = timeToMinutes(input.endTime);
  if (startMinutes === null || endMinutes === null) {
    return { ok: false, error: 'Enter valid start and end times (HH:MM).' };
  }
  if (endMinutes <= startMinutes) {
    return { ok: false, error: 'End time must be after start time.' };
  }

  const workingDays = [...new Set(input.workingDays.map(Number))]
    .filter(day => Number.isInteger(day) && day >= 1 && day <= 7)
    .sort((a, b) => a - b);
  if (workingDays.length === 0) {
    return { ok: false, error: 'Select at least one working day.' };
  }

  const timezone = input.timezone.trim();
  if (!isValidIanaTimezone(timezone)) {
    return {
      ok: false,
      error: `Invalid IANA timezone "${timezone}". Example: Asia/Kolkata.`,
    };
  }

  const lateAfterMinutes = Math.round(input.lateAfterMinutes);
  const durationMinutes = endMinutes - startMinutes;
  if (
    !Number.isFinite(lateAfterMinutes) ||
    lateAfterMinutes < 0 ||
    lateAfterMinutes > 720
  ) {
    return {
      ok: false,
      error: 'Late threshold must be between 0 and 720 minutes.',
    };
  }
  if (lateAfterMinutes > durationMinutes) {
    return {
      ok: false,
      error: `Late threshold (${lateAfterMinutes} min) cannot exceed schedule duration (${durationMinutes} min).`,
    };
  }

  const payload = {
    name,
    location_id: locationId,
    start_time: normalizeTimeHHMM(input.startTime),
    end_time: normalizeTimeHHMM(input.endTime),
    working_days: workingDays,
    timezone,
    late_after_minutes: lateAfterMinutes,
    late_mark_allowed: Boolean(input.lateMarkAllowed),
    is_active: Boolean(input.isActive),
  };

  const supabase = await createSupabaseServerClient();
  const selectColumns =
    'id, name, location_id, start_time, end_time, working_days, timezone, late_after_minutes, late_mark_allowed, is_active, created_at, updated_at, attendance_locations(id, name, is_active)';

  const result = input.id
    ? await supabase
        .from('attendance_schedules')
        .update(payload)
        .eq('id', input.id)
        .select(selectColumns)
        .single()
    : await supabase
        .from('attendance_schedules')
        .insert(payload)
        .select(selectColumns)
        .single();

  if (result.error || !result.data) {
    return {
      ok: false,
      error:
        result.error?.message || 'Failed to save attendance schedule in Supabase.',
    };
  }

  revalidatePath('/schedules');
  revalidatePath('/dashboard');

  return {
    ok: true,
    data: mapScheduleRow(result.data as unknown as JoinedScheduleRow),
  };
}

export async function toggleScheduleActiveAction(
  id: string,
  isActive: boolean,
): Promise<ActionResult> {
  await requireAdminUser();

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from('attendance_schedules')
    .update({ is_active: isActive })
    .eq('id', id);

  if (error) {
    return { ok: false, error: error.message };
  }

  revalidatePath('/schedules');
  revalidatePath('/dashboard');
  return { ok: true };
}

export async function deleteScheduleAction(id: string): Promise<ActionResult> {
  await requireAdminUser();

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from('attendance_schedules')
    .delete()
    .eq('id', id);

  if (error) {
    return { ok: false, error: error.message };
  }

  revalidatePath('/schedules');
  revalidatePath('/dashboard');
  return { ok: true };
}
