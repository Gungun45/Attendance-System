import { Linking, PermissionsAndroid, Platform } from 'react-native';
import Geolocation, {
  type GeolocationError,
  type GeolocationResponse,
} from '@react-native-community/geolocation';
import type { RegistrationLocationSnapshot } from '../../types';
import { AppError } from '../../utils';

export function openAppSettings(): void {
  Linking.openSettings().catch(() => {
    // Ignore if platform refuses to open settings.
  });
}

function mapGeolocationError(error: GeolocationError): AppError {
  switch (error.code) {
    case 1:
      return new AppError(
        'PERMISSION_DENIED',
        `Location permission denied (${error.message || 'code 1'}). Please allow location access to continue.`,
      );
    case 2:
      return new AppError(
        'LOCATION_UNAVAILABLE',
        `Location provider unavailable (${error.message || 'GPS may be turned off'}). Turn on device Location / GPS and try again.`,
      );
    case 3:
      return new AppError(
        'LOCATION_UNAVAILABLE',
        `Location request timed out (${error.message || 'code 3'}). Move to an open area or check emulator GPS settings and retry.`,
      );
    default:
      return new AppError(
        'LOCATION_UNAVAILABLE',
        error.message || 'Could not read current location from device.',
      );
  }
}

function getCurrentPositionAsync(): Promise<GeolocationResponse> {
  return new Promise((resolve, reject) => {
    Geolocation.getCurrentPosition(
      position => resolve(position),
      error => reject(mapGeolocationError(error)),
      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 5000,
      },
    );
  });
}

function requestIosLocationPermission(): Promise<void> {
  return new Promise((resolve, reject) => {
    Geolocation.requestAuthorization(
      () => resolve(),
      error => reject(mapGeolocationError(error)),
    );
  });
}

export async function requestAndroidLocationPermission(): Promise<void> {
  const fineStatus = await PermissionsAndroid.request(
    PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
    {
      title: 'Location Permission Required',
      message:
        'FaceSync requires your location to verify registration and campus attendance. You cannot continue without allowing location access.',
      buttonPositive: 'Allow',
      buttonNegative: 'Deny',
    },
  );

  if (fineStatus === PermissionsAndroid.RESULTS.GRANTED) {
    return;
  }

  if (fineStatus === PermissionsAndroid.RESULTS.NEVER_ASK_AGAIN) {
    throw new AppError(
      'PERMISSION_BLOCKED',
      'Location permission is blocked. Open Settings and enable Location access for FaceSync to continue.',
    );
  }

  throw new AppError(
    'PERMISSION_DENIED',
    'Location permission was denied. Please allow location access to proceed.',
  );
}

export const locationService = {
  /**
   * Requests runtime location permission and retrieves real device GPS coordinates.
   * Throws AppError with the real failure cause — never returns mock coordinates.
   */
  async requestAndFetchLocation(): Promise<RegistrationLocationSnapshot> {
    if (Platform.OS === 'android') {
      await requestAndroidLocationPermission();
    } else if (Platform.OS === 'ios') {
      await requestIosLocationPermission();
    }

    const position = await getCurrentPositionAsync();
    return {
      latitude: position.coords.latitude,
      longitude: position.coords.longitude,
      accuracyMeters:
        typeof position.coords.accuracy === 'number'
          ? Math.round(position.coords.accuracy)
          : null,
      capturedAt: new Date(position.timestamp || Date.now()).toISOString(),
    };
  },
};
