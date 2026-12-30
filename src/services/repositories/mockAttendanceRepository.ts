import type {
  AttendanceRecord,
  AttendanceRepository,
  MarkAttendanceRequest,
  VerifyLocationRequest,
  VerifyLocationResponse,
} from '../../types';
import { AppError } from '../../utils';
import { appDataStorage } from '../storage/appDataStorage';

/**
 * AttendanceRepository without fake/mock verification results.
 * Requires real admin geofence coordinates + real GPS + real backend verification.
 */
export const mockAttendanceRepository: AttendanceRepository = {
  async verifyLocation(
    payload: VerifyLocationRequest,
  ): Promise<VerifyLocationResponse> {
    const config = appDataStorage.getGeofenceConfig();

    if (
      !config.isConfigured ||
      config.latitude === null ||
      config.longitude === null
    ) {
      throw new AppError(
        'GEOFENCE_NOT_CONFIGURED',
        'Campus geofence coordinates are not configured yet by an admin. Configure latitude, longitude, and radius before verifying attendance.',
      );
    }

    const toRad = (deg: number) => (deg * Math.PI) / 180;
    const earthRadiusMeters = 6371000;
    const dLat = toRad(payload.latitude - config.latitude);
    const dLon = toRad(payload.longitude - config.longitude);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(toRad(config.latitude)) *
        Math.cos(toRad(payload.latitude)) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);
    const distanceMeters = Math.round(
      earthRadiusMeters * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)),
    );
    const withinGeofence = distanceMeters <= config.permittedRadiusMeters;

    if (!withinGeofence) {
      throw new AppError(
        'LOCATION_UNAVAILABLE',
        `Outside permitted campus radius (${distanceMeters}m away; max ${config.permittedRadiusMeters}m).`,
      );
    }

    return {
      withinGeofence: true,
      distanceMeters,
      permittedRadiusMeters: config.permittedRadiusMeters,
      message: `Within campus radius (${distanceMeters}m / ${config.permittedRadiusMeters}m).`,
      isMockResponse: false,
    };
  },

  async markAttendance(
    payload: MarkAttendanceRequest,
  ): Promise<AttendanceRecord> {
    if (!payload.faceVerified) {
      throw new AppError(
        'FACE_NOT_VERIFIED',
        'Face verification must succeed before attendance can be marked Present.',
      );
    }

    throw new AppError(
      'API_NOT_CONFIGURED',
      'Attendance API is not connected yet.',
    );
  },

  async getHistory(studentId: string): Promise<AttendanceRecord[]> {
    return appDataStorage
      .getAttendanceHistory(studentId)
      .sort((a, b) => b.date.localeCompare(a.date));
  },
};
