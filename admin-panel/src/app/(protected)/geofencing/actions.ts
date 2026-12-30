'use server';

import { revalidatePath } from 'next/cache';
import { requireAdminUser } from '@/lib/auth/requireAdmin';
import type {
  AttendanceLocationItem,
  GeocodeResult,
} from '@/lib/geofencing/types';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export interface SaveLocationInput {
  id: string | null;
  name: string;
  latitude: number;
  longitude: number;
  radiusMeters: number;
  isActive: boolean;
}

export interface ActionResult<T = void> {
  ok: boolean;
  data?: T;
  error?: string;
}

interface LocationRpcRow {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  radius_meters: number;
  is_active: boolean;
  created_at: string;
}

function mapLocationRow(row: LocationRpcRow): AttendanceLocationItem {
  return {
    id: row.id,
    name: row.name,
    latitude: Number(row.latitude),
    longitude: Number(row.longitude),
    radiusMeters: Number(row.radius_meters),
    isActive: Boolean(row.is_active),
    createdAt: row.created_at,
  };
}

export async function saveLocationAction(
  input: SaveLocationInput,
): Promise<ActionResult<AttendanceLocationItem>> {
  await requireAdminUser();

  const name = input.name.trim();
  if (!name) {
    return { ok: false, error: 'Location name is required.' };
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
    return {
      ok: false,
      error: 'Radius must be between 10 and 50,000 metres.',
    };
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.rpc('save_attendance_location', {
    p_id: input.id,
    p_name: name,
    p_latitude: input.latitude,
    p_longitude: input.longitude,
    p_radius_meters: radiusMeters,
    p_is_active: input.isActive,
  });

  if (error || !data || !Array.isArray(data) || data.length === 0) {
    return {
      ok: false,
      error: error?.message || 'Failed to save attendance location in Supabase.',
    };
  }

  revalidatePath('/geofencing');
  revalidatePath('/dashboard');

  return {
    ok: true,
    data: mapLocationRow(data[0] as LocationRpcRow),
  };
}

export async function toggleLocationActiveAction(
  id: string,
  isActive: boolean,
): Promise<ActionResult> {
  await requireAdminUser();

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from('attendance_locations')
    .update({ is_active: isActive })
    .eq('id', id);

  if (error) {
    return { ok: false, error: error.message };
  }

  revalidatePath('/geofencing');
  revalidatePath('/dashboard');
  return { ok: true };
}

export async function deleteLocationAction(id: string): Promise<ActionResult> {
  await requireAdminUser();

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from('attendance_locations')
    .delete()
    .eq('id', id);

  if (error) {
    return {
      ok: false,
      error: error.message.includes('foreign key')
        ? 'Cannot delete this location because schedules or attendance records reference it. Deactivate it instead.'
        : error.message,
    };
  }

  revalidatePath('/geofencing');
  revalidatePath('/dashboard');
  return { ok: true };
}

/**
 * Free OpenStreetMap Nominatim place search (no API key required).
 */
export async function searchPlaceAction(
  query: string,
): Promise<ActionResult<GeocodeResult[]>> {
  await requireAdminUser();

  const trimmed = query.trim();
  if (trimmed.length < 3) {
    return { ok: false, error: 'Enter at least 3 characters to search.' };
  }

  try {
    const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=5&q=${encodeURIComponent(trimmed)}`;
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'FaceSyncAdminDashboard/1.0',
        Accept: 'application/json',
      },
      cache: 'no-store',
    });

    if (!response.ok) {
      return {
        ok: false,
        error: `OpenStreetMap search returned HTTP ${response.status}. You can click directly on the map or enter coordinates manually.`,
      };
    }

    const raw = (await response.json()) as Array<{
      place_id: number;
      display_name: string;
      lat: string;
      lon: string;
    }>;

    const results: GeocodeResult[] = raw
      .map(item => ({
        placeId: String(item.place_id),
        displayName: item.display_name,
        latitude: Number(item.lat),
        longitude: Number(item.lon),
      }))
      .filter(
        item =>
          Number.isFinite(item.latitude) && Number.isFinite(item.longitude),
      );

    return { ok: true, data: results };
  } catch (error) {
    return {
      ok: false,
      error:
        error instanceof Error
          ? error.message
          : 'Could not reach OpenStreetMap search service.',
    };
  }
}
