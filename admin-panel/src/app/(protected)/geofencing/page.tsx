import { GeofencingManager } from '@/components/geofencing/GeofencingManager';
import { requireAdminUser } from '@/lib/auth/requireAdmin';
import type { AttendanceLocationItem } from '@/lib/geofencing/types';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

interface LocationRpcRow {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  radius_meters: number;
  is_active: boolean;
  created_at: string;
}

export default async function GeofencingPage() {
  await requireAdminUser();
  const supabase = await createSupabaseServerClient();

  const { data, error } = await supabase.rpc(
    'get_attendance_locations_with_coords',
  );

  const initialLocations: AttendanceLocationItem[] = (
    (data ?? []) as LocationRpcRow[]
  ).map(row => ({
    id: row.id,
    name: row.name,
    latitude: Number(row.latitude),
    longitude: Number(row.longitude),
    radiusMeters: Number(row.radius_meters),
    isActive: Boolean(row.is_active),
    createdAt: row.created_at,
  }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">
          Geofencing Management
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Select exact campus coordinates and configure the permitted attendance
          radius stored in PostGIS.
        </p>
      </div>

      {error ? (
        <div
          role="alert"
          className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          Could not load attendance locations: {error.message}
        </div>
      ) : null}

      <GeofencingManager initialLocations={initialLocations} />
    </div>
  );
}
