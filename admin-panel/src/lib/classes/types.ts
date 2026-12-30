export interface ClassLocationOption {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  radiusMeters: number;
  isActive: boolean;
}

export interface OpenSessionSummary {
  id: string;
  title: string;
  opensAt: string;
  closesAt: string;
  lateAfterAt: string | null;
  timezone: string;
  status: 'open' | 'closed';
  presentCount: number;
}

export interface ClassListItem {
  id: string;
  name: string;
  code: string;
  department: string | null;
  description: string | null;
  locationId: string | null;
  locationName: string | null;
  locationLat: number | null;
  locationLng: number | null;
  locationRadiusMeters: number | null;
  isActive: boolean;
  enrolledCount: number;
  activeSession: OpenSessionSummary | null;
  createdAt: string;
}

export interface ClassStudentRow {
  id: string;
  studentCode: string;
  fullName: string;
  email: string;
  department: string | null;
  course: string | null;
  isActive: boolean;
  enrolled: boolean;
  presentSessions: number;
  totalSessions: number;
}

export interface ClassSessionRow {
  id: string;
  title: string;
  locationId: string;
  locationName: string;
  opensAt: string;
  closesAt: string;
  lateAfterAt: string | null;
  timezone: string;
  status: 'open' | 'closed';
  closedAt: string | null;
  presentCount: number;
  lateCount: number;
}

export function isSessionCurrentlyLive(
  status: 'open' | 'closed',
  opensAt: string,
  closesAt: string,
  nowMs: number,
): boolean {
  if (status !== 'open') {
    return false;
  }
  const openMs = new Date(opensAt).getTime();
  const closeMs = new Date(closesAt).getTime();
  return nowMs >= openMs && nowMs <= closeMs;
}

export function formatRemainingCountdown(closesAt: string, nowMs: number): string {
  const diffSec = Math.max(
    0,
    Math.floor((new Date(closesAt).getTime() - nowMs) / 1000),
  );
  if (diffSec <= 0) {
    return 'Closed';
  }
  const hrs = Math.floor(diffSec / 3600);
  const mins = Math.floor((diffSec % 3600) / 60);
  const secs = diffSec % 60;
  if (hrs > 0) {
    return `${hrs}h ${String(mins).padStart(2, '0')}m`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}
