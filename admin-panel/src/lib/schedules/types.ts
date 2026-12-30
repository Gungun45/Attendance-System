export interface AttendanceScheduleItem {
  id: string;
  name: string;
  locationId: string;
  locationName: string;
  locationActive: boolean;
  startTime: string;
  endTime: string;
  workingDays: number[];
  timezone: string;
  lateAfterMinutes: number;
  lateMarkAllowed: boolean;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ScheduleLocationOption {
  id: string;
  name: string;
  isActive: boolean;
}

export const WEEKDAY_OPTIONS: ReadonlyArray<{
  iso: number;
  short: string;
  label: string;
}> = [
  { iso: 1, short: 'Mon', label: 'Monday' },
  { iso: 2, short: 'Tue', label: 'Tuesday' },
  { iso: 3, short: 'Wed', label: 'Wednesday' },
  { iso: 4, short: 'Thu', label: 'Thursday' },
  { iso: 5, short: 'Fri', label: 'Friday' },
  { iso: 6, short: 'Sat', label: 'Saturday' },
  { iso: 7, short: 'Sun', label: 'Sunday' },
];

export const COMMON_TIMEZONES: ReadonlyArray<{
  value: string;
  label: string;
}> = [
  { value: 'Asia/Kolkata', label: 'Asia/Kolkata (IST, UTC+05:30)' },
  { value: 'UTC', label: 'UTC (Coordinated Universal Time)' },
  { value: 'Asia/Dubai', label: 'Asia/Dubai (GST, UTC+04:00)' },
  { value: 'Asia/Singapore', label: 'Asia/Singapore (SGT, UTC+08:00)' },
  { value: 'Asia/Tokyo', label: 'Asia/Tokyo (JST, UTC+09:00)' },
  { value: 'Europe/London', label: 'Europe/London (GMT/BST)' },
  { value: 'Europe/Berlin', label: 'Europe/Berlin (CET/CEST)' },
  { value: 'America/New_York', label: 'America/New_York (ET)' },
  { value: 'America/Chicago', label: 'America/Chicago (CT)' },
  { value: 'America/Denver', label: 'America/Denver (MT)' },
  { value: 'America/Los_Angeles', label: 'America/Los_Angeles (PT)' },
  { value: 'Australia/Sydney', label: 'Australia/Sydney (AET)' },
];

export function normalizeTimeHHMM(raw: string): string {
  const match = /^(\d{2}):(\d{2})(?::\d{2})?$/.exec(raw.trim());
  if (!match) {
    return raw;
  }
  return `${match[1]}:${match[2]}`;
}

export function timeToMinutes(hhmm: string): number | null {
  const match = /^(\d{2}):(\d{2})(?::\d{2})?$/.exec(hhmm.trim());
  if (!match) {
    return null;
  }
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) {
    return null;
  }
  return hours * 60 + minutes;
}

export function formatMinutesAsHHMM(totalMinutes: number): string {
  const clamped = ((Math.round(totalMinutes) % 1440) + 1440) % 1440;
  const hours = Math.floor(clamped / 60);
  const minutes = clamped % 60;
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
}

export function formatDurationMinutes(durationMinutes: number): string {
  if (!Number.isFinite(durationMinutes) || durationMinutes <= 0) {
    return '—';
  }
  const hours = Math.floor(durationMinutes / 60);
  const minutes = durationMinutes % 60;
  if (hours === 0) {
    return `${minutes}m`;
  }
  if (minutes === 0) {
    return `${hours}h`;
  }
  return `${hours}h ${minutes}m`;
}

export function formatWorkingDaysSummary(days: number[]): string {
  const sorted = [...new Set(days)].sort((a, b) => a - b);
  if (sorted.length === 7) {
    return 'Every day';
  }
  if (sorted.length === 5 && sorted.join(',') === '1,2,3,4,5') {
    return 'Mon–Fri';
  }
  if (sorted.length === 6 && sorted.join(',') === '1,2,3,4,5,6') {
    return 'Mon–Sat';
  }
  if (sorted.length === 2 && sorted.join(',') === '6,7') {
    return 'Weekends';
  }
  const labels = new Map(WEEKDAY_OPTIONS.map(d => [d.iso, d.short]));
  return sorted.map(d => labels.get(d) ?? String(d)).join(', ');
}

export function isValidIanaTimezone(timezone: string): boolean {
  const tz = timezone.trim();
  if (!tz) {
    return false;
  }
  try {
    Intl.DateTimeFormat(undefined, { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

export function formatCampusClock(timezone: string, date: Date): string | null {
  if (!isValidIanaTimezone(timezone)) {
    return null;
  }
  try {
    return new Intl.DateTimeFormat('en-US', {
      timeZone: timezone,
      weekday: 'short',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    }).format(date);
  } catch {
    return null;
  }
}
