import type {
  AttendanceRecord,
  AttendanceRepository,
  CampusGeofenceConfig,
  MarkAttendanceRequest,
  OpenAttendanceSession,
  VerifyLocationRequest,
  VerifyLocationResponse,
} from '../../types';
import { AppError } from '../../utils';
import { getSupabaseClient } from './supabaseClient';

interface AttendanceRow {
  id: string;
  student_id: string;
  class_id: string | null;
  session_id: string | null;
  location_id: string | null;
  attendance_date: string;
  check_in_time: string | null;
  distance_meters: number | null;
  face_verified: boolean | null;
  is_late: boolean | null;
  status: 'present' | 'absent';
  classes?:
    | { name: string; code: string }
    | { name: string; code: string }[]
    | null;
}

interface OpenSessionRpcRow {
  session_id: string;
  title: string;
  class_id: string;
  class_name: string;
  class_code: string;
  department: string | null;
  location_id: string;
  location_name: string;
  latitude: number;
  longitude: number;
  radius_meters: number;
  opens_at: string;
  closes_at: string;
  late_after_at: string | null;
  timezone: string;
  already_marked: boolean;
}

interface GeofenceEvalRow {
  id: string;
  name: string;
  radius_meters: number;
  distance_meters: number;
  within_geofence: boolean;
}

async function extractFunctionErrorMessage(
  error: unknown,
  fallback: string,
): Promise<string> {
  if (error && typeof error === 'object' && 'context' in error) {
    const context = (error as { context?: unknown }).context;
    if (context && typeof context === 'object' && 'json' in context) {
      try {
        const body = (await (
          context as { json: () => Promise<unknown> }
        ).json()) as {
          error?: string;
        };
        if (typeof body?.error === 'string' && body.error.trim()) {
          return body.error;
        }
      } catch {
        // Fall through to generic message
      }
    }
  }
  if (error instanceof Error && error.message.trim()) {
    return error.message;
  }
  return fallback;
}

export const supabaseAttendanceRepository: AttendanceRepository = {
  /**
   * Fetches currently OPEN admin-triggered attendance sessions for classes
   * the signed-in student is enrolled in, including each class's geolocation.
   */
  async getActiveConfig(): Promise<CampusGeofenceConfig> {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase.rpc(
      'get_open_attendance_sessions_for_student',
    );

    if (error) {
      throw new AppError('NETWORK_ERROR', error.message);
    }

    const openSessions: OpenAttendanceSession[] = (
      (data ?? []) as OpenSessionRpcRow[]
    ).map(row => ({
      sessionId: row.session_id,
      title: row.title,
      classId: row.class_id,
      className: row.class_name,
      classCode: row.class_code,
      department: row.department ?? null,
      locationId: row.location_id,
      locationName: row.location_name,
      latitude: Number(row.latitude),
      longitude: Number(row.longitude),
      radiusMeters: Number(row.radius_meters),
      opensAt: row.opens_at,
      closesAt: row.closes_at,
      lateAfterAt: row.late_after_at ?? null,
      timezone: row.timezone,
      alreadyMarked: Boolean(row.already_marked),
    }));

    if (openSessions.length === 0) {
      return {
        campusLabel: 'Attendance Closed',
        latitude: null,
        longitude: null,
        permittedRadiusMeters: 0,
        deadlineTimeLocal: 'Waiting for admin to open attendance',
        openSessions: [],
        isConfigured: false,
        isMockConfig: false,
      };
    }

    const primary = openSessions[0];
    const closeStr = new Date(primary.closesAt).toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
    });

    return {
      campusLabel: `${primary.classCode} — ${primary.locationName}`,
      latitude: primary.latitude,
      longitude: primary.longitude,
      permittedRadiusMeters: primary.radiusMeters,
      deadlineTimeLocal: `${closeStr} (${primary.timezone})`,
      scheduleName: primary.title,
      scheduleTimezone: primary.timezone,
      openSessions,
      isConfigured: true,
      isMockConfig: false,
    };
  },

  /**
   * Evaluates student coordinates strictly server-side using PostGIS ST_Distance/ST_DWithin.
   */
  async verifyLocation(
    payload: VerifyLocationRequest,
  ): Promise<VerifyLocationResponse> {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase.rpc('evaluate_geofence_distance', {
      p_latitude: payload.latitude,
      p_longitude: payload.longitude,
      p_location_id: payload.locationId ?? null,
    });

    if (error) {
      throw new AppError('NETWORK_ERROR', error.message);
    }

    const rows = (data ?? []) as GeofenceEvalRow[];
    if (rows.length === 0) {
      throw new AppError(
        'GEOFENCE_NOT_CONFIGURED',
        'No active geolocation is configured for this class yet.',
      );
    }

    const matched = rows.find(row => row.within_geofence);
    if (!matched) {
      const closest = rows[0];
      throw new AppError(
        'LOCATION_UNAVAILABLE',
        `Outside ${closest.name} (${closest.distance_meters}m away; allowed radius: ${closest.radius_meters}m).`,
      );
    }

    return {
      withinGeofence: true,
      distanceMeters: matched.distance_meters,
      permittedRadiusMeters: matched.radius_meters,
      campusName: matched.name,
      message: `Within ${matched.name} (${matched.distance_meters}m / ${matched.radius_meters}m).`,
      isMockResponse: false,
    };
  },

  /**
   * Submits check-in to the server-side mark-attendance Edge Function.
   * Server enforces: JWT, student is_active, admin-opened time window,
   * class enrollment, PostGIS class geolocation, and face registration record.
   */
  async markAttendance(
    payload: MarkAttendanceRequest,
  ): Promise<AttendanceRecord> {
    const supabase = getSupabaseClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      throw new AppError('UNAUTHORIZED', 'Please sign in again to continue.');
    }

    const { data, error } = await supabase.functions.invoke('mark-attendance', {
      body: {
        sessionId: payload.sessionId ?? null,
        latitude: payload.latitude,
        longitude: payload.longitude,
        captureSessionId: payload.captureSessionId ?? '',
        detectionSnapshot: payload.detectionSnapshot ?? null,
      },
    });

    if (error) {
      const msg = await extractFunctionErrorMessage(
        error,
        'Server rejected attendance check-in.',
      );
      throw new AppError('NETWORK_ERROR', msg);
    }

    const response = data as {
      record?: AttendanceRow;
      className?: string;
      classCode?: string;
      campusName?: string;
      distanceMeters?: number;
      isLate?: boolean;
      message?: string;
      error?: string;
    };

    if (!response?.record) {
      throw new AppError(
        'NETWORK_ERROR',
        response?.error || 'Could not verify attendance on the server.',
      );
    }

    const row = response.record;
    return {
      id: row.id,
      studentId: payload.studentId,
      date: row.attendance_date,
      status: row.status,
      checkInTime: row.check_in_time,
      locationVerified: Boolean(row.location_id),
      faceVerified: Boolean(row.face_verified),
      isLate: Boolean(row.is_late),
      distanceMeters:
        row.distance_meters !== null ? Number(row.distance_meters) : null,
      className:
        response.classCode && response.className
          ? `${response.classCode} — ${response.className}`
          : null,
      notes:
        response.message || 'Server-verified attendance saved in Supabase.',
      isMockRecord: false,
    };
  },

  async getHistory(studentId: string): Promise<AttendanceRecord[]> {
    const supabase = getSupabaseClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return [];
    }

    const { data, error } = await supabase
      .from('attendance_records')
      .select(
        'id, student_id, class_id, session_id, location_id, attendance_date, check_in_time, distance_meters, face_verified, is_late, status, classes(name, code)',
      )
      .eq('student_id', user.id)
      .order('attendance_date', { ascending: false })
      .order('created_at', { ascending: false });

    if (error) {
      throw new AppError('NETWORK_ERROR', error.message);
    }

    return ((data ?? []) as AttendanceRow[]).map(row => {
      const cls = Array.isArray(row.classes) ? row.classes[0] : row.classes;
      return {
        id: row.id,
        studentId,
        date: row.attendance_date,
        status: row.status,
        checkInTime: row.check_in_time,
        locationVerified: Boolean(row.location_id),
        faceVerified: Boolean(row.face_verified),
        isLate: Boolean(row.is_late),
        distanceMeters:
          row.distance_meters !== null ? Number(row.distance_meters) : null,
        className: cls ? `${cls.code} — ${cls.name}` : null,
        notes: row.is_late
          ? 'Loaded from Supabase (Marked Late).'
          : row.location_id
            ? 'Server-verified attendance loaded from Supabase.'
            : 'Loaded from Supabase attendance_records.',
        isMockRecord: false,
      };
    });
  },
};
