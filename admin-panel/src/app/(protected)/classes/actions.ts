'use server';

import { revalidatePath } from 'next/cache';
import { requireAdminUser } from '@/lib/auth/requireAdmin';
import type {
  ClassLocationOption,
  ClassSessionRow,
} from '@/lib/classes/types';
import { isValidIanaTimezone } from '@/lib/schedules/types';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export interface ActionResult<T = void> {
  ok: boolean;
  data?: T;
  error?: string;
}

function revalidateClassViews(classId?: string) {
  revalidatePath('/classes');
  if (classId) {
    revalidatePath(`/classes/${classId}`);
  }
  revalidatePath('/dashboard');
  revalidatePath('/attendance');
  revalidatePath('/students');
  revalidatePath('/geofencing');
}

export async function saveClassAction(input: {
  id: string | null;
  name: string;
  code: string;
  department: string;
  description: string;
  locationId: string | null;
  isActive: boolean;
}): Promise<ActionResult<{ id: string }>> {
  await requireAdminUser();

  const name = input.name.trim();
  const code = input.code.trim().toUpperCase();
  if (!name) {
    return { ok: false, error: 'Class name is required.' };
  }
  if (!code) {
    return { ok: false, error: 'Class code is required (e.g. CSE-301).' };
  }

  const supabase = await createSupabaseServerClient();
  const payload = {
    name,
    code,
    department: input.department.trim() || null,
    description: input.description.trim() || null,
    location_id: input.locationId?.trim() || null,
    is_active: Boolean(input.isActive),
  };

  const result = input.id
    ? await supabase
        .from('classes')
        .update(payload)
        .eq('id', input.id)
        .select('id')
        .single()
    : await supabase.from('classes').insert(payload).select('id').single();

  if (result.error || !result.data) {
    return {
      ok: false,
      error: result.error?.message.includes('classes_code_key')
        ? `Class code "${code}" already exists. Choose a unique code.`
        : result.error?.message || 'Could not save class.',
    };
  }

  const savedId = result.data.id as string;
  revalidateClassViews(savedId);
  return { ok: true, data: { id: savedId } };
}

export async function toggleClassActiveAction(
  classId: string,
  isActive: boolean,
): Promise<ActionResult> {
  await requireAdminUser();
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from('classes')
    .update({ is_active: isActive })
    .eq('id', classId);

  if (error) {
    return { ok: false, error: error.message };
  }
  revalidateClassViews(classId);
  return { ok: true };
}

export async function deleteClassAction(classId: string): Promise<ActionResult> {
  await requireAdminUser();
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from('classes').delete().eq('id', classId);
  if (error) {
    return { ok: false, error: error.message };
  }
  revalidateClassViews(classId);
  return { ok: true };
}

export async function assignClassLocationAction(
  classId: string,
  locationId: string | null,
): Promise<ActionResult> {
  await requireAdminUser();
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from('classes')
    .update({ location_id: locationId })
    .eq('id', classId);

  if (error) {
    return { ok: false, error: error.message };
  }
  revalidateClassViews(classId);
  return { ok: true };
}

/**
 * Creates or updates a PostGIS location for a specific class and links it immediately.
 */
export async function saveClassGeolocationAction(input: {
  classId: string;
  locationId: string | null;
  locationName: string;
  latitude: number;
  longitude: number;
  radiusMeters: number;
}): Promise<ActionResult<ClassLocationOption>> {
  await requireAdminUser();

  const name = input.locationName.trim();
  if (!name) {
    return { ok: false, error: 'Location label is required.' };
  }
  if (
    !Number.isFinite(input.latitude) ||
    input.latitude < -90 ||
    input.latitude > 90
  ) {
    return { ok: false, error: 'Latitude must be between -90 and 90.' };
  }
  if (
    !Number.isFinite(input.longitude) ||
    input.longitude < -180 ||
    input.longitude > 180
  ) {
    return { ok: false, error: 'Longitude must be between -180 and 180.' };
  }
  const radiusMeters = Math.round(input.radiusMeters);
  if (!Number.isFinite(radiusMeters) || radiusMeters < 10 || radiusMeters > 50000) {
    return { ok: false, error: 'Radius must be between 10 and 50,000 metres.' };
  }

  const supabase = await createSupabaseServerClient();
  const { data: savedRows, error: rpcErr } = await supabase.rpc(
    'save_attendance_location',
    {
      p_id: input.locationId,
      p_name: name,
      p_latitude: input.latitude,
      p_longitude: input.longitude,
      p_radius_meters: radiusMeters,
      p_is_active: true,
    },
  );

  if (rpcErr || !Array.isArray(savedRows) || savedRows.length === 0) {
    return {
      ok: false,
      error: rpcErr?.message || 'Could not save class geolocation.',
    };
  }

  const loc = savedRows[0] as {
    id: string;
    name: string;
    latitude: number;
    longitude: number;
    radius_meters: number;
    is_active: boolean;
  };

  const { error: linkErr } = await supabase
    .from('classes')
    .update({ location_id: loc.id })
    .eq('id', input.classId);

  if (linkErr) {
    return { ok: false, error: linkErr.message };
  }

  revalidateClassViews(input.classId);
  return {
    ok: true,
    data: {
      id: loc.id,
      name: loc.name,
      latitude: Number(loc.latitude),
      longitude: Number(loc.longitude),
      radiusMeters: Number(loc.radius_meters),
      isActive: Boolean(loc.is_active),
    },
  };
}

export async function setClassEnrollmentAction(
  classId: string,
  studentId: string,
  enrolled: boolean,
): Promise<ActionResult> {
  await requireAdminUser();
  const supabase = await createSupabaseServerClient();

  const { error } = enrolled
    ? await supabase
        .from('class_students')
        .upsert(
          { class_id: classId, student_id: studentId },
          { onConflict: 'class_id,student_id' },
        )
    : await supabase
        .from('class_students')
        .delete()
        .eq('class_id', classId)
        .eq('student_id', studentId);

  if (error) {
    return { ok: false, error: error.message };
  }

  revalidateClassViews(classId);
  revalidatePath(`/students/${studentId}`);
  return { ok: true };
}

export async function enrollAllActiveStudentsAction(
  classId: string,
): Promise<ActionResult<{ addedCount: number }>> {
  await requireAdminUser();
  const supabase = await createSupabaseServerClient();

  const { data: activeStudents, error: studentErr } = await supabase
    .from('students')
    .select('id')
    .eq('is_active', true);

  if (studentErr) {
    return { ok: false, error: studentErr.message };
  }

  const ids = (activeStudents ?? []).map(row => row.id as string);
  if (ids.length === 0) {
    return { ok: true, data: { addedCount: 0 } };
  }

  const rows = ids.map(studentId => ({
    class_id: classId,
    student_id: studentId,
  }));

  const { error } = await supabase
    .from('class_students')
    .upsert(rows, { onConflict: 'class_id,student_id', ignoreDuplicates: true });

  if (error) {
    return { ok: false, error: error.message };
  }

  revalidateClassViews(classId);
  return { ok: true, data: { addedCount: ids.length } };
}

export async function openAttendanceSessionAction(input: {
  classId: string;
  locationId: string;
  title: string;
  opensAtIso: string;
  closesAtIso: string;
  lateAfterMinutes: number | null;
  timezone: string;
}): Promise<ActionResult<ClassSessionRow>> {
  const admin = await requireAdminUser();

  const title = input.title.trim();
  if (!title) {
    return { ok: false, error: 'Session title is required.' };
  }
  if (!input.locationId.trim()) {
    return {
      ok: false,
      error: 'Assign a geolocation to this class before opening attendance.',
    };
  }
  if (!isValidIanaTimezone(input.timezone)) {
    return { ok: false, error: `Invalid timezone "${input.timezone}".` };
  }

  const opensAt = new Date(input.opensAtIso);
  const closesAt = new Date(input.closesAtIso);
  if (Number.isNaN(opensAt.getTime()) || Number.isNaN(closesAt.getTime())) {
    return { ok: false, error: 'Enter valid open and close timestamps.' };
  }
  if (closesAt.getTime() <= opensAt.getTime()) {
    return { ok: false, error: 'Close time must be after open time.' };
  }

  let lateAfterAt: string | null = null;
  if (
    input.lateAfterMinutes !== null &&
    Number.isFinite(input.lateAfterMinutes) &&
    input.lateAfterMinutes >= 0
  ) {
    const lateMs = Math.min(
      closesAt.getTime(),
      opensAt.getTime() + Math.round(input.lateAfterMinutes) * 60_000,
    );
    lateAfterAt = new Date(lateMs).toISOString();
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from('attendance_sessions')
    .insert({
      class_id: input.classId,
      location_id: input.locationId,
      title,
      opens_at: opensAt.toISOString(),
      closes_at: closesAt.toISOString(),
      late_after_at: lateAfterAt,
      timezone: input.timezone.trim(),
      status: 'open',
      opened_by: admin.userId,
    })
    .select(
      'id, title, location_id, opens_at, closes_at, late_after_at, timezone, status, closed_at, attendance_locations(name)',
    )
    .single();

  if (error || !data) {
    return {
      ok: false,
      error: error?.message || 'Could not open attendance window.',
    };
  }

  const loc = Array.isArray(data.attendance_locations)
    ? (data.attendance_locations[0] ?? null)
    : data.attendance_locations;

  revalidateClassViews(input.classId);
  return {
    ok: true,
    data: {
      id: data.id as string,
      title: data.title as string,
      locationId: data.location_id as string,
      locationName: (loc as { name?: string } | null)?.name ?? 'Class Location',
      opensAt: data.opens_at as string,
      closesAt: data.closes_at as string,
      lateAfterAt: (data.late_after_at as string | null) ?? null,
      timezone: data.timezone as string,
      status: data.status as 'open' | 'closed',
      closedAt: (data.closed_at as string | null) ?? null,
      presentCount: 0,
      lateCount: 0,
    },
  };
}

export async function closeAttendanceSessionAction(
  sessionId: string,
  classId: string,
): Promise<ActionResult> {
  await requireAdminUser();
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from('attendance_sessions')
    .update({ status: 'closed', closed_at: new Date().toISOString() })
    .eq('id', sessionId);

  if (error) {
    return { ok: false, error: error.message };
  }

  revalidateClassViews(classId);
  return { ok: true };
}

export async function extendAttendanceSessionAction(
  sessionId: string,
  classId: string,
  extraMinutes: number,
): Promise<ActionResult<{ closesAt: string }>> {
  await requireAdminUser();
  if (!Number.isFinite(extraMinutes) || extraMinutes <= 0 || extraMinutes > 240) {
    return { ok: false, error: 'Extension must be between 1 and 240 minutes.' };
  }

  const supabase = await createSupabaseServerClient();
  const { data: current, error: fetchErr } = await supabase
    .from('attendance_sessions')
    .select('closes_at')
    .eq('id', sessionId)
    .single();

  if (fetchErr || !current) {
    return { ok: false, error: fetchErr?.message || 'Session not found.' };
  }

  const baseMs = Math.max(
    Date.now(),
    new Date(current.closes_at as string).getTime(),
  );
  const nextClosesAt = new Date(
    baseMs + Math.round(extraMinutes) * 60_000,
  ).toISOString();

  const { error } = await supabase
    .from('attendance_sessions')
    .update({ closes_at: nextClosesAt, status: 'open', closed_at: null })
    .eq('id', sessionId);

  if (error) {
    return { ok: false, error: error.message };
  }

  revalidateClassViews(classId);
  return { ok: true, data: { closesAt: nextClosesAt } };
}
