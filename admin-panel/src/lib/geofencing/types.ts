export interface AttendanceLocationItem {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  radiusMeters: number;
  isActive: boolean;
  createdAt: string;
}

export interface GeocodeResult {
  placeId: string;
  displayName: string;
  latitude: number;
  longitude: number;
}
