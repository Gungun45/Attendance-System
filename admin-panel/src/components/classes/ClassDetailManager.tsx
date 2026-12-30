'use client';

import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState, useTransition } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Crosshair,
  Loader2,
  Lock,
  MapPin,
  Plus,
  Radio,
  Save,
  Search,
  UserPlus,
  Users,
} from 'lucide-react';
import {
  assignClassLocationAction,
  closeAttendanceSessionAction,
  enrollAllActiveStudentsAction,
  extendAttendanceSessionAction,
  openAttendanceSessionAction,
  saveClassGeolocationAction,
  setClassEnrollmentAction,
} from '@/app/(protected)/classes/actions';
import { searchPlaceAction } from '@/app/(protected)/geofencing/actions';
import {
  formatRemainingCountdown,
  isSessionCurrentlyLive,
  type ClassLocationOption,
  type ClassSessionRow,
  type ClassStudentRow,
} from '@/lib/classes/types';
import type { GeocodeResult } from '@/lib/geofencing/types';
import { COMMON_TIMEZONES } from '@/lib/schedules/types';

const LeafletCampusMap = dynamic(
  () =>
    import('@/components/geofencing/LeafletCampusMap').then(mod => ({
      default: mod.LeafletCampusMap,
    })),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[360px] w-full items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 text-sm text-slate-500">
        Loading interactive OpenStreetMap...
      </div>
    ),
  },
);

export interface ClassDetailManagerProps {
  classId: string;
  className: string;
  classCode: string;
  initialLocation: ClassLocationOption | null;
  allLocations: ClassLocationOption[];
  initialStudents: ClassStudentRow[];
  initialSessions: ClassSessionRow[];
}

const DURATION_PRESETS = [5, 10, 15, 30, 60];

function toDatetimeLocalValue(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function ClassDetailManager({
  classId,
  className,
  classCode,
  initialLocation,
  allLocations,
  initialStudents,
  initialSessions,
}: ClassDetailManagerProps) {
  const router = useRouter();
  const [nowMs, setNowMs] = useState<number | null>(null);

  // Location editor state
  const [selectedExistingLocId, setSelectedExistingLocId] = useState(
    initialLocation?.id ?? '',
  );
  const [locLabel, setLocLabel] = useState(
    initialLocation?.name ?? `${classCode} Classroom`,
  );
  const [latInput, setLatInput] = useState(
    initialLocation ? initialLocation.latitude.toFixed(6) : '',
  );
  const [lngInput, setLngInput] = useState(
    initialLocation ? initialLocation.longitude.toFixed(6) : '',
  );
  const [radiusMeters, setRadiusMeters] = useState(
    initialLocation?.radiusMeters ?? 100,
  );
  const [flyToVersion, setFlyToVersion] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<GeocodeResult[]>([]);

  // Session open form state
  const [sessionTitle, setSessionTitle] = useState(`${classCode} Attendance`);
  const [mode, setMode] = useState<'duration' | 'custom'>('duration');
  const [durationMinutes, setDurationMinutes] = useState(15);
  const [lateAfterMinutes, setLateAfterMinutes] = useState(5);
  const [timezone, setTimezone] = useState('Asia/Kolkata');
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');

  // Enrollment search state
  const [studentSearch, setStudentSearch] = useState('');
  const [students, setStudents] = useState<ClassStudentRow[]>(initialStudents);
  const [sessions, setSessions] = useState<ClassSessionRow[]>(initialSessions);
  const [busyStudentId, setBusyStudentId] = useState<string | null>(null);

  const [isPending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<{
    tone: 'success' | 'error';
    message: string;
  } | null>(null);

  useEffect(() => {
    setStudents(initialStudents);
  }, [initialStudents]);

  useEffect(() => {
    setSessions(initialSessions);
  }, [initialSessions]);

  useEffect(() => {
    const now = new Date();
    setNowMs(now.getTime());
    setCustomStart(toDatetimeLocalValue(now));
    setCustomEnd(toDatetimeLocalValue(new Date(now.getTime() + 15 * 60_000)));
    const timer = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const parsedLat = latInput.trim() === '' ? null : Number(latInput);
  const parsedLng = lngInput.trim() === '' ? null : Number(lngInput);
  const validLat =
    parsedLat !== null &&
    Number.isFinite(parsedLat) &&
    parsedLat >= -90 &&
    parsedLat <= 90
      ? parsedLat
      : null;
  const validLng =
    parsedLng !== null &&
    Number.isFinite(parsedLng) &&
    parsedLng >= -180 &&
    parsedLng <= 180
      ? parsedLng
      : null;

  const enrolledCount = useMemo(
    () => students.filter(s => s.enrolled).length,
    [students],
  );

  const liveSession = useMemo(() => {
    if (nowMs === null) {
      return null;
    }
    return (
      sessions.find(s =>
        isSessionCurrentlyLive(s.status, s.opensAt, s.closesAt, nowMs),
      ) ?? null
    );
  }, [sessions, nowMs]);

  const filteredStudents = useMemo(() => {
    const q = studentSearch.trim().toLowerCase();
    return students.filter(s => {
      if (!q) {
        return true;
      }
      return (
        s.fullName.toLowerCase().includes(q) ||
        s.studentCode.toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q)
      );
    });
  }, [students, studentSearch]);

  const handleOpenSession = (event: React.FormEvent) => {
    event.preventDefault();
    setFeedback(null);

    if (!initialLocation) {
      setFeedback({
        tone: 'error',
        message: 'Save or assign a classroom geolocation below before opening attendance.',
      });
      return;
    }

    const now = new Date();
    const opensAtIso =
      mode === 'custom' && customStart
        ? new Date(customStart).toISOString()
        : now.toISOString();
    const closesAtIso =
      mode === 'custom' && customEnd
        ? new Date(customEnd).toISOString()
        : new Date(now.getTime() + durationMinutes * 60_000).toISOString();

    startTransition(async () => {
      const res = await openAttendanceSessionAction({
        classId,
        locationId: initialLocation.id,
        title: sessionTitle,
        opensAtIso,
        closesAtIso,
        lateAfterMinutes,
        timezone,
      });
      if (!res.ok || !res.data) {
        setFeedback({
          tone: 'error',
          message: res.error || 'Could not open attendance window.',
        });
        return;
      }
      setSessions(prev => [res.data!, ...prev]);
      setFeedback({
        tone: 'success',
        message: `Attendance opened for "${className}"! Students enrolled in this class can now mark attendance within ${initialLocation.radiusMeters}m.`,
      });
      router.refresh();
    });
  };

  const handleCloseSession = (sessionId: string) => {
    setFeedback(null);
    startTransition(async () => {
      const res = await closeAttendanceSessionAction(sessionId, classId);
      if (!res.ok) {
        setFeedback({ tone: 'error', message: res.error || 'Close failed.' });
        return;
      }
      setSessions(prev =>
        prev.map(s =>
          s.id === sessionId
            ? { ...s, status: 'closed', closedAt: new Date().toISOString() }
            : s,
        ),
      );
      setFeedback({
        tone: 'success',
        message: 'Attendance window closed. Students can no longer mark attendance.',
      });
      router.refresh();
    });
  };

  const handleExtendSession = (sessionId: string, extraMins: number) => {
    setFeedback(null);
    startTransition(async () => {
      const res = await extendAttendanceSessionAction(
        sessionId,
        classId,
        extraMins,
      );
      if (!res.ok || !res.data) {
        setFeedback({ tone: 'error', message: res.error || 'Extend failed.' });
        return;
      }
      setSessions(prev =>
        prev.map(s =>
          s.id === sessionId
            ? { ...s, closesAt: res.data!.closesAt, status: 'open' }
            : s,
        ),
      );
      setFeedback({
        tone: 'success',
        message: `Extended attendance window by +${extraMins} minutes.`,
      });
      router.refresh();
    });
  };

  const handleAssignExistingLocation = () => {
    setFeedback(null);
    startTransition(async () => {
      const res = await assignClassLocationAction(
        classId,
        selectedExistingLocId || null,
      );
      if (!res.ok) {
        setFeedback({ tone: 'error', message: res.error || 'Update failed.' });
        return;
      }
      const picked = allLocations.find(l => l.id === selectedExistingLocId);
      if (picked) {
        setLocLabel(picked.name);
        setLatInput(picked.latitude.toFixed(6));
        setLngInput(picked.longitude.toFixed(6));
        setRadiusMeters(picked.radiusMeters);
        setFlyToVersion(prev => prev + 1);
      }
      setFeedback({
        tone: 'success',
        message: 'Linked classroom geolocation successfully.',
      });
      router.refresh();
    });
  };

  const handleSearchPlace = (event: React.FormEvent) => {
    event.preventDefault();
    startTransition(async () => {
      const res = await searchPlaceAction(searchQuery);
      if (!res.ok) {
        setFeedback({
          tone: 'error',
          message: res.error || 'Search failed.',
        });
        return;
      }
      setSearchResults(res.data ?? []);
    });
  };

  const handleUseMyLocation = () => {
    if (!navigator.geolocation) {
      setFeedback({ tone: 'error', message: 'Browser geolocation unavailable.' });
      return;
    }
    navigator.geolocation.getCurrentPosition(
      pos => {
        setLatInput(pos.coords.latitude.toFixed(6));
        setLngInput(pos.coords.longitude.toFixed(6));
        setFlyToVersion(prev => prev + 1);
      },
      err => setFeedback({ tone: 'error', message: err.message }),
      { enableHighAccuracy: true, timeout: 10000 },
    );
  };

  const handleSaveMapLocation = (event: React.FormEvent) => {
    event.preventDefault();
    setFeedback(null);
    if (validLat === null || validLng === null) {
      setFeedback({
        tone: 'error',
        message: 'Click the map or enter valid latitude/longitude coordinates.',
      });
      return;
    }

    startTransition(async () => {
      const res = await saveClassGeolocationAction({
        classId,
        locationId:
          selectedExistingLocId && selectedExistingLocId === initialLocation?.id
            ? initialLocation.id
            : null,
        locationName: locLabel,
        latitude: validLat,
        longitude: validLng,
        radiusMeters,
      });
      if (!res.ok || !res.data) {
        setFeedback({
          tone: 'error',
          message: res.error || 'Could not save geolocation.',
        });
        return;
      }
      setSelectedExistingLocId(res.data.id);
      setFeedback({
        tone: 'success',
        message: `Saved classroom geolocation "${res.data.name}" (${res.data.radiusMeters}m radius) for ${className}.`,
      });
      router.refresh();
    });
  };

  const handleToggleStudentEnrollment = async (student: ClassStudentRow) => {
    const next = !student.enrolled;
    setBusyStudentId(student.id);
    setFeedback(null);
    const res = await setClassEnrollmentAction(classId, student.id, next);
    setBusyStudentId(null);
    if (!res.ok) {
      setFeedback({ tone: 'error', message: res.error || 'Update failed.' });
      return;
    }
    setStudents(prev =>
      prev.map(s => (s.id === student.id ? { ...s, enrolled: next } : s)),
    );
    router.refresh();
  };

  const handleEnrollAll = () => {
    setFeedback(null);
    startTransition(async () => {
      const res = await enrollAllActiveStudentsAction(classId);
      if (!res.ok) {
        setFeedback({ tone: 'error', message: res.error || 'Enroll failed.' });
        return;
      }
      setStudents(prev =>
        prev.map(s => (s.isActive ? { ...s, enrolled: true } : s)),
      );
      setFeedback({
        tone: 'success',
        message: `Enrolled all active students (${res.data?.addedCount ?? 0} total active).`,
      });
      router.refresh();
    });
  };

  return (
    <div className="space-y-6">
      {feedback ? (
        <div
          role={feedback.tone === 'error' ? 'alert' : 'status'}
          className={`flex items-start gap-2.5 rounded-2xl border px-4 py-3 text-sm ${
            feedback.tone === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-red-200 bg-red-50 text-red-700'
          }`}
        >
          {feedback.tone === 'success' ? (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          ) : (
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          )}
          <span>{feedback.message}</span>
        </div>
      ) : null}

      {/* Section 1: Live Session Control OR Open Attendance Window */}
      {liveSession && nowMs !== null ? (
        <section className="rounded-2xl border border-emerald-300 bg-emerald-50 p-6 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-600 text-white">
                <Radio className="h-6 w-6 animate-pulse" />
              </div>
              <div>
                <p className="text-xs font-bold uppercase tracking-wide text-emerald-700">
                  Attendance Currently Open
                </p>
                <h2 className="text-xl font-bold text-slate-900">
                  {liveSession.title}
                </h2>
                <p className="mt-0.5 text-sm text-slate-700">
                  {liveSession.presentCount} / {enrolledCount} enrolled students
                  marked present • Closes at{' '}
                  {new Date(liveSession.closesAt).toLocaleTimeString('en-US', {
                    hour: 'numeric',
                    minute: '2-digit',
                  })}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-300 bg-white px-4 py-2.5 font-mono text-lg font-bold text-emerald-700">
                <Clock className="h-4 w-4" />
                {formatRemainingCountdown(liveSession.closesAt, nowMs)}
              </span>
              <button
                type="button"
                onClick={() => handleExtendSession(liveSession.id, 5)}
                disabled={isPending}
                className="rounded-xl border border-emerald-300 bg-white px-3 py-2.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 disabled:opacity-50"
              >
                +5 min
              </button>
              <button
                type="button"
                onClick={() => handleExtendSession(liveSession.id, 10)}
                disabled={isPending}
                className="rounded-xl border border-emerald-300 bg-white px-3 py-2.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 disabled:opacity-50"
              >
                +10 min
              </button>
              <button
                type="button"
                onClick={() => handleCloseSession(liveSession.id)}
                disabled={isPending}
                className="inline-flex items-center gap-1.5 rounded-xl bg-red-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-50"
              >
                <Lock className="h-3.5 w-3.5" />
                Close Attendance Now
              </button>
            </div>
          </div>
        </section>
      ) : (
        <form
          onSubmit={handleOpenSession}
          className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
        >
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Open Attendance for a Particular Time
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Attendance is currently <strong>CLOSED</strong>. Students can
                mark attendance only while an opened window is active.
              </p>
            </div>
            <div className="flex rounded-xl border border-slate-200 bg-slate-50 p-1 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setMode('duration')}
                className={`rounded-lg px-3 py-1.5 ${mode === 'duration' ? 'bg-white text-[#1664e8] shadow-xs' : 'text-slate-600'}`}
              >
                Open Now
              </button>
              <button
                type="button"
                onClick={() => setMode('custom')}
                className={`rounded-lg px-3 py-1.5 ${mode === 'custom' ? 'bg-white text-[#1664e8] shadow-xs' : 'text-slate-600'}`}
              >
                Custom Window
              </button>
            </div>
          </div>

          <div className="mt-4 grid gap-4 md:grid-cols-12">
            <div className="md:col-span-4">
              <label
                htmlFor="session-title"
                className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600"
              >
                Session Title
              </label>
              <input
                id="session-title"
                type="text"
                value={sessionTitle}
                onChange={e => setSessionTitle(e.target.value)}
                required
                className="w-full rounded-xl border border-slate-200 bg-[#f4f8ff] px-3 py-2.5 text-sm text-slate-900 focus:border-[#1664e8] focus:bg-white focus:outline-none"
              />
            </div>

            {mode === 'duration' ? (
              <div className="md:col-span-4">
                <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                  Keep Open For
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {DURATION_PRESETS.map(mins => (
                    <button
                      key={mins}
                      type="button"
                      onClick={() => setDurationMinutes(mins)}
                      className={`rounded-xl border px-3 py-2 text-xs font-semibold ${
                        durationMinutes === mins
                          ? 'border-[#1664e8] bg-[#1664e8] text-white'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {mins}m
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <>
                <div className="md:col-span-2">
                  <label
                    htmlFor="custom-start"
                    className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600"
                  >
                    Opens At
                  </label>
                  <input
                    id="custom-start"
                    type="datetime-local"
                    value={customStart}
                    onChange={e => setCustomStart(e.target.value)}
                    required
                    className="w-full rounded-xl border border-slate-200 bg-[#f4f8ff] px-2.5 py-2 text-xs text-slate-900 focus:border-[#1664e8] focus:bg-white focus:outline-none"
                  />
                </div>
                <div className="md:col-span-2">
                  <label
                    htmlFor="custom-end"
                    className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600"
                  >
                    Closes At
                  </label>
                  <input
                    id="custom-end"
                    type="datetime-local"
                    value={customEnd}
                    onChange={e => setCustomEnd(e.target.value)}
                    required
                    className="w-full rounded-xl border border-slate-200 bg-[#f4f8ff] px-2.5 py-2 text-xs text-slate-900 focus:border-[#1664e8] focus:bg-white focus:outline-none"
                  />
                </div>
              </>
            )}

            <div className="md:col-span-2">
              <label
                htmlFor="session-late"
                className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600"
              >
                Late After (min)
              </label>
              <input
                id="session-late"
                type="number"
                min={0}
                max={240}
                value={lateAfterMinutes}
                onChange={e => setLateAfterMinutes(Number(e.target.value) || 0)}
                className="w-full rounded-xl border border-slate-200 bg-[#f4f8ff] px-3 py-2.5 font-mono text-sm text-slate-900 focus:border-[#1664e8] focus:bg-white focus:outline-none"
              />
            </div>

            <div className="md:col-span-2">
              <label
                htmlFor="session-tz"
                className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600"
              >
                Timezone
              </label>
              <select
                id="session-tz"
                value={timezone}
                onChange={e => setTimezone(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-[#f4f8ff] px-2.5 py-2.5 text-xs text-slate-900 focus:border-[#1664e8] focus:bg-white focus:outline-none"
              >
                {COMMON_TIMEZONES.map(tz => (
                  <option key={tz.value} value={tz.value}>
                    {tz.value}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-slate-500">
              {initialLocation
                ? `Geofence: ${initialLocation.name} (${initialLocation.radiusMeters}m) • ${enrolledCount} enrolled students`
                : 'Set a classroom geolocation below to enable opening attendance.'}
            </p>
            <button
              type="submit"
              disabled={isPending || !initialLocation}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Radio className="h-4 w-4" />
              )}
              Open Attendance Now
            </button>
          </div>
        </form>
      )}

      {/* Section 2: Per-Class Geolocation (Map + Saved Picker) */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
              <MapPin className="h-4 w-4 text-[#1664e8]" />
              Class Geolocation
            </h2>
            <p className="text-xs text-slate-500">
              Set the exact classroom/lab coordinates and permitted radius for{' '}
              <strong>{className}</strong>.
            </p>
          </div>

          {allLocations.length > 0 ? (
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={selectedExistingLocId}
                onChange={e => setSelectedExistingLocId(e.target.value)}
                aria-label="Pick existing campus location"
                className="rounded-xl border border-slate-200 bg-[#f4f8ff] px-3 py-2 text-xs text-slate-800"
              >
                <option value="">Use existing location...</option>
                {allLocations.map(l => (
                  <option key={l.id} value={l.id}>
                    {l.name} ({l.radiusMeters}m)
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={handleAssignExistingLocation}
                disabled={isPending}
                className="rounded-xl border border-blue-200 bg-[#edf4ff] px-3 py-2 text-xs font-semibold text-[#1664e8] hover:bg-blue-100 disabled:opacity-50"
              >
                Link Selected
              </button>
            </div>
          ) : null}
        </div>

        <div className="grid gap-5 xl:grid-cols-12">
          <div className="space-y-3 xl:col-span-7">
            <form onSubmit={handleSearchPlace} className="flex gap-2">
              <input
                type="text"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="Search building, campus, or address (OpenStreetMap)..."
                className="flex-1 rounded-xl border border-slate-200 bg-[#f4f8ff] px-3 py-2 text-sm text-slate-900 focus:border-[#1664e8] focus:bg-white focus:outline-none"
              />
              <button
                type="submit"
                disabled={isPending}
                className="rounded-xl bg-[#1664e8] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0f4ec0]"
              >
                Search
              </button>
              <button
                type="button"
                onClick={handleUseMyLocation}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <Crosshair className="h-3.5 w-3.5 text-[#1664e8]" />
                GPS
              </button>
            </form>

            {searchResults.length > 0 ? (
              <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
                {searchResults.map(item => (
                  <li key={item.placeId}>
                    <button
                      type="button"
                      onClick={() => {
                        setLatInput(item.latitude.toFixed(6));
                        setLngInput(item.longitude.toFixed(6));
                        setFlyToVersion(prev => prev + 1);
                        setSearchResults([]);
                      }}
                      className="w-full px-3 py-2 text-left text-xs text-slate-700 hover:bg-[#edf4ff]"
                    >
                      {item.displayName}
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}

            <LeafletCampusMap
              latitude={validLat}
              longitude={validLng}
              radiusMeters={radiusMeters}
              flyToVersion={flyToVersion}
              onSelectCoordinates={(lat, lng) => {
                setLatInput(lat.toFixed(6));
                setLngInput(lng.toFixed(6));
              }}
            />
          </div>

          <form
            onSubmit={handleSaveMapLocation}
            className="space-y-4 rounded-2xl border border-slate-100 bg-slate-50/70 p-5 xl:col-span-5"
          >
            <div>
              <label
                htmlFor="cls-loc-name"
                className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600"
              >
                Location Label
              </label>
              <input
                id="cls-loc-name"
                type="text"
                value={locLabel}
                onChange={e => setLocLabel(e.target.value)}
                required
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="cls-lat"
                  className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600"
                >
                  Latitude
                </label>
                <input
                  id="cls-lat"
                  type="number"
                  step="any"
                  value={latInput}
                  onChange={e => setLatInput(e.target.value)}
                  required
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-mono text-sm text-slate-900"
                />
              </div>
              <div>
                <label
                  htmlFor="cls-lng"
                  className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600"
                >
                  Longitude
                </label>
                <input
                  id="cls-lng"
                  type="number"
                  step="any"
                  value={lngInput}
                  onChange={e => setLngInput(e.target.value)}
                  required
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-mono text-sm text-slate-900"
                />
              </div>
            </div>

            <div>
              <div className="mb-1 flex items-center justify-between text-xs">
                <span className="font-semibold uppercase tracking-wide text-slate-600">
                  Radius (metres)
                </span>
                <span className="font-mono font-bold text-[#1664e8]">
                  {radiusMeters} m
                </span>
              </div>
              <input
                type="range"
                min={25}
                max={2000}
                step={25}
                value={Math.min(2000, Math.max(25, radiusMeters))}
                onChange={e => setRadiusMeters(Number(e.target.value))}
                className="mb-2 w-full accent-[#1664e8]"
              />
              <input
                type="number"
                min={10}
                max={50000}
                value={radiusMeters}
                onChange={e => setRadiusMeters(Number(e.target.value) || 0)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-mono text-sm text-slate-900"
              />
            </div>

            <button
              type="submit"
              disabled={isPending}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#1664e8] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0f4ec0] disabled:opacity-50"
            >
              <Save className="h-4 w-4" />
              Save Class Geolocation
            </button>
          </form>
        </div>
      </section>

      {/* Section 3: Enrolled Students + Session History */}
      <div className="grid gap-6 xl:grid-cols-12">
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs xl:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-6 py-4">
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-[#1664e8]" />
              <h2 className="text-base font-bold text-slate-900">
                Students ({enrolledCount} enrolled)
              </h2>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleEnrollAll}
                disabled={isPending}
                className="inline-flex items-center gap-1 rounded-xl border border-blue-200 bg-[#edf4ff] px-3 py-1.5 text-xs font-semibold text-[#1664e8] hover:bg-blue-100 disabled:opacity-50"
              >
                <UserPlus className="h-3.5 w-3.5" />
                Enroll All Active
              </button>
            </div>
          </div>

          <div className="border-b border-slate-100 px-6 py-3">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={studentSearch}
                onChange={e => setStudentSearch(e.target.value)}
                placeholder="Search students to enroll or view attendance..."
                className="w-full rounded-xl border border-slate-200 bg-[#f4f8ff] py-2 pl-9 pr-3 text-sm text-slate-900 focus:border-[#1664e8] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          {filteredStudents.length === 0 ? (
            <div className="px-6 py-10 text-center text-sm text-slate-500">
              No students found.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-5 py-3">Student</th>
                    <th className="px-5 py-3">Class Attendance</th>
                    <th className="px-5 py-3 text-right">Enrolled</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredStudents.map(student => (
                    <tr key={student.id} className="hover:bg-slate-50/60">
                      <td className="px-5 py-3">
                        <Link
                          href={`/students/${student.id}`}
                          className="font-semibold text-slate-900 hover:text-[#1664e8]"
                        >
                          {student.fullName}
                        </Link>
                        <p className="text-xs text-slate-500">
                          {student.studentCode}
                          {student.department ? ` • ${student.department}` : ''}
                        </p>
                      </td>
                      <td className="px-5 py-3 text-xs text-slate-600">
                        <Link
                          href={`/students/${student.id}`}
                          className="font-semibold text-[#1664e8] hover:underline"
                        >
                          {student.presentSessions} / {student.totalSessions}{' '}
                          sessions →
                        </Link>
                      </td>
                      <td className="px-5 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => handleToggleStudentEnrollment(student)}
                          disabled={busyStudentId === student.id}
                          className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-semibold transition disabled:opacity-50 ${
                            student.enrolled
                              ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                              : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                          }`}
                        >
                          {busyStudentId === student.id ? (
                            <Loader2 className="h-3 w-3 animate-spin" />
                          ) : student.enrolled ? (
                            <CheckCircle2 className="h-3 w-3" />
                          ) : (
                            <Plus className="h-3 w-3" />
                          )}
                          {student.enrolled ? 'Enrolled' : 'Enroll'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Session History */}
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs xl:col-span-5">
          <div className="border-b border-slate-100 px-6 py-4">
            <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
              <Clock className="h-4 w-4 text-[#1664e8]" />
              Attendance Windows ({sessions.length})
            </h2>
          </div>

          {sessions.length === 0 ? (
            <div className="px-6 py-10 text-center text-sm text-slate-500">
              No attendance windows opened for this class yet.
            </div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {sessions.map(sess => {
                const isLive =
                  nowMs !== null &&
                  isSessionCurrentlyLive(
                    sess.status,
                    sess.opensAt,
                    sess.closesAt,
                    nowMs,
                  );
                return (
                  <li key={sess.id} className="px-6 py-4">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-semibold text-slate-900">
                          {sess.title}
                        </p>
                        <p className="text-xs text-slate-500">
                          {new Date(sess.opensAt).toLocaleString('en-US', {
                            month: 'short',
                            day: 'numeric',
                            hour: 'numeric',
                            minute: '2-digit',
                          })}{' '}
                          –{' '}
                          {new Date(sess.closesAt).toLocaleTimeString('en-US', {
                            hour: 'numeric',
                            minute: '2-digit',
                          })}
                        </p>
                        <p className="mt-1 text-xs font-medium text-slate-700">
                          {sess.presentCount} present
                          {sess.lateCount > 0 ? ` (${sess.lateCount} late)` : ''}
                        </p>
                      </div>
                      <div className="flex flex-col items-end gap-1.5">
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${
                            isLive
                              ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                              : 'border-slate-200 bg-slate-50 text-slate-500'
                          }`}
                        >
                          {isLive ? 'Live' : 'Closed'}
                        </span>
                        <Link
                          href={`/attendance?class=${classId}&session=${sess.id}`}
                          className="text-xs font-semibold text-[#1664e8] hover:underline"
                        >
                          View log →
                        </Link>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
