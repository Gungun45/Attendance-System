'use client';

import Link from 'next/link';
import { useEffect, useState, useTransition } from 'react';
import {
  AlertCircle,
  CalendarClock,
  CheckCircle2,
  Clock,
  Globe,
  Loader2,
  MapPin,
  Pencil,
  Plus,
  Power,
  Save,
  Trash2,
} from 'lucide-react';
import {
  deleteScheduleAction,
  saveScheduleAction,
  toggleScheduleActiveAction,
} from '@/app/(protected)/schedules/actions';
import {
  COMMON_TIMEZONES,
  WEEKDAY_OPTIONS,
  formatCampusClock,
  formatDurationMinutes,
  formatMinutesAsHHMM,
  formatWorkingDaysSummary,
  isValidIanaTimezone,
  timeToMinutes,
  type AttendanceScheduleItem,
  type ScheduleLocationOption,
} from '@/lib/schedules/types';

export interface SchedulesManagerProps {
  initialSchedules: AttendanceScheduleItem[];
  locations: ScheduleLocationOption[];
}

const CUSTOM_TZ_VALUE = '__custom__';
const COMMON_TZ_SET = new Set(COMMON_TIMEZONES.map(t => t.value));
const LATE_PRESETS = [0, 10, 15, 30];

export function SchedulesManager({
  initialSchedules,
  locations,
}: SchedulesManagerProps) {
  const defaultLocationId =
    locations.find(loc => loc.isActive)?.id ?? locations[0]?.id ?? '';

  const [schedules, setSchedules] =
    useState<AttendanceScheduleItem[]>(initialSchedules);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [locationId, setLocationId] = useState(defaultLocationId);
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('17:00');
  const [workingDays, setWorkingDays] = useState<number[]>([1, 2, 3, 4, 5]);
  const [timezoneSelect, setTimezoneSelect] = useState('Asia/Kolkata');
  const [customTimezone, setCustomTimezone] = useState('');
  const [lateAfterMinutes, setLateAfterMinutes] = useState(15);
  const [lateMarkAllowed, setLateMarkAllowed] = useState(true);
  const [isActive, setIsActive] = useState(true);

  const [now, setNow] = useState<Date | null>(null);
  const [isSaving, startSave] = useTransition();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    tone: 'success' | 'error';
    message: string;
  } | null>(null);

  useEffect(() => {
    setNow(new Date());
    const timer = window.setInterval(() => setNow(new Date()), 30000);
    return () => window.clearInterval(timer);
  }, []);

  const resolvedTimezone =
    timezoneSelect === CUSTOM_TZ_VALUE
      ? customTimezone.trim()
      : timezoneSelect;
  const tzValid = isValidIanaTimezone(resolvedTimezone);
  const campusClock =
    now && tzValid ? formatCampusClock(resolvedTimezone, now) : null;

  const startMins = timeToMinutes(startTime);
  const endMins = timeToMinutes(endTime);
  const durationMins =
    startMins !== null && endMins !== null && endMins > startMins
      ? endMins - startMins
      : null;
  const lateCutoffLabel =
    startMins !== null && durationMins !== null
      ? formatMinutesAsHHMM(
          Math.min(endMins!, startMins + Math.max(0, lateAfterMinutes)),
        )
      : null;

  const activeSchedules = schedules.filter(item => item.isActive);
  const hasLocations = locations.length > 0;

  const sortSchedules = (list: AttendanceScheduleItem[]) =>
    [...list].sort((a, b) => {
      if (a.isActive !== b.isActive) {
        return Number(b.isActive) - Number(a.isActive);
      }
      return a.startTime.localeCompare(b.startTime);
    });

  const resetForm = () => {
    setEditingId(null);
    setName('');
    setLocationId(defaultLocationId);
    setStartTime('09:00');
    setEndTime('17:00');
    setWorkingDays([1, 2, 3, 4, 5]);
    setTimezoneSelect('Asia/Kolkata');
    setCustomTimezone('');
    setLateAfterMinutes(15);
    setLateMarkAllowed(true);
    setIsActive(true);
    setFeedback(null);
  };

  const handleEdit = (item: AttendanceScheduleItem) => {
    setEditingId(item.id);
    setName(item.name);
    setLocationId(item.locationId);
    setStartTime(item.startTime);
    setEndTime(item.endTime);
    setWorkingDays(item.workingDays);
    if (COMMON_TZ_SET.has(item.timezone)) {
      setTimezoneSelect(item.timezone);
      setCustomTimezone('');
    } else {
      setTimezoneSelect(CUSTOM_TZ_VALUE);
      setCustomTimezone(item.timezone);
    }
    setLateAfterMinutes(item.lateAfterMinutes);
    setLateMarkAllowed(item.lateMarkAllowed);
    setIsActive(item.isActive);
    setFeedback(null);
  };

  const toggleDay = (iso: number) => {
    setWorkingDays(prev =>
      prev.includes(iso)
        ? prev.filter(d => d !== iso)
        : [...prev, iso].sort((a, b) => a - b),
    );
  };

  const handleSave = (event: React.FormEvent) => {
    event.preventDefault();
    setFeedback(null);

    if (!hasLocations) {
      setFeedback({
        tone: 'error',
        message:
          'Create at least one campus location in Geofencing before saving a schedule.',
      });
      return;
    }

    if (workingDays.length === 0) {
      setFeedback({
        tone: 'error',
        message: 'Select at least one working day.',
      });
      return;
    }

    if (!tzValid) {
      setFeedback({
        tone: 'error',
        message: `Enter a valid IANA timezone (for example Asia/Kolkata or UTC).`,
      });
      return;
    }

    if (durationMins === null) {
      setFeedback({
        tone: 'error',
        message: 'End time must be after start time.',
      });
      return;
    }

    startSave(async () => {
      const res = await saveScheduleAction({
        id: editingId,
        name,
        locationId,
        startTime,
        endTime,
        workingDays,
        timezone: resolvedTimezone,
        lateAfterMinutes,
        lateMarkAllowed,
        isActive,
      });

      if (!res.ok || !res.data) {
        setFeedback({
          tone: 'error',
          message: res.error || 'Could not save attendance schedule.',
        });
        return;
      }

      const saved = res.data;
      setSchedules(prev => {
        const exists = prev.some(item => item.id === saved.id);
        const next = exists
          ? prev.map(item => (item.id === saved.id ? saved : item))
          : [saved, ...prev];
        return sortSchedules(next);
      });

      setEditingId(saved.id);
      setFeedback({
        tone: 'success',
        message: editingId
          ? `Updated schedule "${saved.name}" in Supabase.`
          : `Saved schedule "${saved.name}" in Supabase.`,
      });
    });
  };

  const handleToggleActive = async (item: AttendanceScheduleItem) => {
    setBusyId(item.id);
    setFeedback(null);
    const nextActive = !item.isActive;
    const res = await toggleScheduleActiveAction(item.id, nextActive);
    setBusyId(null);

    if (!res.ok) {
      setFeedback({
        tone: 'error',
        message: res.error || 'Could not update schedule status.',
      });
      return;
    }

    setSchedules(prev =>
      sortSchedules(
        prev.map(row =>
          row.id === item.id ? { ...row, isActive: nextActive } : row,
        ),
      ),
    );
    if (editingId === item.id) {
      setIsActive(nextActive);
    }
    setFeedback({
      tone: 'success',
      message: `"${item.name}" is now ${nextActive ? 'Active' : 'Inactive'}.`,
    });
  };

  const handleDelete = async (item: AttendanceScheduleItem) => {
    if (!window.confirm(`Delete attendance schedule "${item.name}"?`)) {
      return;
    }
    setBusyId(item.id);
    setFeedback(null);
    const res = await deleteScheduleAction(item.id);
    setBusyId(null);

    if (!res.ok) {
      setFeedback({
        tone: 'error',
        message: res.error || 'Could not delete schedule.',
      });
      return;
    }

    setSchedules(prev => prev.filter(row => row.id !== item.id));
    if (editingId === item.id) {
      resetForm();
    }
    setFeedback({ tone: 'success', message: `Deleted "${item.name}".` });
  };

  return (
    <div className="space-y-6">
      {/* Currently Active Schedule Banner */}
      <section className="rounded-2xl border border-blue-200 bg-[#edf4ff] p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#1664e8] text-white">
              <CalendarClock className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-[#1664e8]">
                Active Attendance Schedule
              </p>
              {activeSchedules.length === 0 ? (
                <p className="mt-0.5 text-sm font-medium text-slate-700">
                  No active schedule configured yet. Create a schedule linked to
                  a campus location below.
                </p>
              ) : (
                <p className="mt-0.5 text-sm font-semibold text-slate-900">
                  {activeSchedules[0].name}{' '}
                  <span className="font-normal text-slate-600">
                    ({activeSchedules[0].locationName} •{' '}
                    {activeSchedules[0].startTime}–{activeSchedules[0].endTime}{' '}
                    • {formatWorkingDaysSummary(activeSchedules[0].workingDays)}{' '}
                    • {activeSchedules[0].timezone})
                  </span>
                  {activeSchedules.length > 1
                    ? ` +${activeSchedules.length - 1} more active`
                    : ''}
                </p>
              )}
            </div>
          </div>

          <span className="rounded-full border border-blue-200 bg-white px-3 py-1 text-xs font-semibold text-[#1664e8]">
            {activeSchedules.length} Active
          </span>
        </div>
      </section>

      {!hasLocations ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-5 py-4 text-sm text-amber-900">
          <div className="flex items-start gap-2.5">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            <span>
              No campus locations exist yet. Schedules must be linked to a
              location in <code className="font-mono">attendance_locations</code>
              .
            </span>
          </div>
          <Link
            href="/geofencing"
            className="rounded-xl bg-[#1664e8] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#0f4ec0]"
          >
            Add Campus in Geofencing →
          </Link>
        </div>
      ) : null}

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

      {/* Form + Preview */}
      <div className="grid gap-6 xl:grid-cols-12">
        <form
          onSubmit={handleSave}
          className="h-fit space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs xl:col-span-5"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">
              {editingId ? 'Edit Attendance Schedule' : 'New Attendance Schedule'}
            </h2>
            {editingId ? (
              <button
                type="button"
                onClick={resetForm}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-50"
              >
                <Plus className="h-3.5 w-3.5" />
                New
              </button>
            ) : null}
          </div>

          <div>
            <label
              htmlFor="schedule-name"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600"
            >
              Schedule Name
            </label>
            <input
              id="schedule-name"
              type="text"
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="e.g. Morning Academic Shift"
              required
              className="w-full rounded-xl border border-slate-200 bg-[#f4f8ff] px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#1664e8] focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100"
            />
          </div>

          <div>
            <label
              htmlFor="schedule-location"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600"
            >
              Campus Location
            </label>
            <select
              id="schedule-location"
              value={locationId}
              onChange={e => setLocationId(e.target.value)}
              disabled={!hasLocations}
              required
              className="w-full rounded-xl border border-slate-200 bg-[#f4f8ff] px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#1664e8] focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100 disabled:opacity-60"
            >
              {!hasLocations ? (
                <option value="">No locations configured yet</option>
              ) : (
                locations.map(loc => (
                  <option key={loc.id} value={loc.id}>
                    {loc.name} {loc.isActive ? '(Active)' : '(Inactive)'}
                  </option>
                ))
              )}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="start-time"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600"
              >
                Start Time
              </label>
              <input
                id="start-time"
                type="time"
                value={startTime}
                onChange={e => setStartTime(e.target.value)}
                required
                className="w-full rounded-xl border border-slate-200 bg-[#f4f8ff] px-3 py-2.5 font-mono text-sm text-slate-900 focus:border-[#1664e8] focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100"
              />
            </div>
            <div>
              <label
                htmlFor="end-time"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600"
              >
                End Time
              </label>
              <input
                id="end-time"
                type="time"
                value={endTime}
                onChange={e => setEndTime(e.target.value)}
                required
                className="w-full rounded-xl border border-slate-200 bg-[#f4f8ff] px-3 py-2.5 font-mono text-sm text-slate-900 focus:border-[#1664e8] focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="campus-timezone"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600"
            >
              Campus Timezone (IANA)
            </label>
            <select
              id="campus-timezone"
              value={timezoneSelect}
              onChange={e => setTimezoneSelect(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-[#f4f8ff] px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#1664e8] focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100"
            >
              {COMMON_TIMEZONES.map(tz => (
                <option key={tz.value} value={tz.value}>
                  {tz.label}
                </option>
              ))}
              <option value={CUSTOM_TZ_VALUE}>Other IANA timezone...</option>
            </select>
            {timezoneSelect === CUSTOM_TZ_VALUE ? (
              <input
                type="text"
                value={customTimezone}
                onChange={e => setCustomTimezone(e.target.value)}
                placeholder="e.g. Asia/Dhaka or Africa/Nairobi"
                required
                className="mt-2 w-full rounded-xl border border-slate-200 bg-[#f4f8ff] px-3.5 py-2 font-mono text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#1664e8] focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100"
              />
            ) : null}
          </div>

          <div>
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                Working Days
              </span>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => setWorkingDays([1, 2, 3, 4, 5])}
                  className="rounded-md border border-slate-200 px-2 py-0.5 text-[11px] font-medium text-slate-600 hover:bg-slate-50"
                >
                  Mon–Fri
                </button>
                <button
                  type="button"
                  onClick={() => setWorkingDays([1, 2, 3, 4, 5, 6])}
                  className="rounded-md border border-slate-200 px-2 py-0.5 text-[11px] font-medium text-slate-600 hover:bg-slate-50"
                >
                  Mon–Sat
                </button>
                <button
                  type="button"
                  onClick={() => setWorkingDays([1, 2, 3, 4, 5, 6, 7])}
                  className="rounded-md border border-slate-200 px-2 py-0.5 text-[11px] font-medium text-slate-600 hover:bg-slate-50"
                >
                  All
                </button>
              </div>
            </div>
            <div className="grid grid-cols-7 gap-1.5">
              {WEEKDAY_OPTIONS.map(day => {
                const selected = workingDays.includes(day.iso);
                return (
                  <button
                    key={day.iso}
                    type="button"
                    aria-pressed={selected}
                    aria-label={day.label}
                    onClick={() => toggleDay(day.iso)}
                    className={`rounded-xl border py-2 text-xs font-semibold transition ${
                      selected
                        ? 'border-[#1664e8] bg-[#1664e8] text-white'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {day.short}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="late-minutes"
                className="text-xs font-semibold uppercase tracking-wide text-slate-600"
              >
                Late After (minutes)
              </label>
              <div className="flex gap-1">
                {LATE_PRESETS.map(mins => (
                  <button
                    key={mins}
                    type="button"
                    onClick={() => setLateAfterMinutes(mins)}
                    className={`rounded-md px-2 py-0.5 text-[11px] font-semibold transition ${
                      lateAfterMinutes === mins
                        ? 'bg-[#1664e8] text-white'
                        : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    {mins}m
                  </button>
                ))}
              </div>
            </div>
            <input
              id="late-minutes"
              type="number"
              min={0}
              max={720}
              value={lateAfterMinutes}
              onChange={e => setLateAfterMinutes(Number(e.target.value) || 0)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 font-mono text-sm text-slate-900 focus:border-[#1664e8] focus:outline-none focus:ring-2 focus:ring-blue-100"
            />
            <label className="flex cursor-pointer items-center justify-between gap-3 pt-1">
              <div>
                <p className="text-sm font-semibold text-slate-800">
                  Allow Late Check-In
                </p>
                <p className="text-xs text-slate-500">
                  {lateMarkAllowed
                    ? 'Accept check-ins after cutoff and flag as late'
                    : 'Close check-ins strictly after the late cutoff'}
                </p>
              </div>
              <input
                type="checkbox"
                checked={lateMarkAllowed}
                onChange={e => setLateMarkAllowed(e.target.checked)}
                className="h-4 w-4 accent-[#1664e8]"
              />
            </label>
          </div>

          <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3">
            <div>
              <p className="text-sm font-semibold text-slate-800">
                Active Schedule
              </p>
              <p className="text-xs text-slate-500">
                Enforced during attendance window validation
              </p>
            </div>
            <input
              type="checkbox"
              checked={isActive}
              onChange={e => setIsActive(e.target.checked)}
              className="h-4 w-4 accent-[#1664e8]"
            />
          </label>

          <button
            type="submit"
            disabled={isSaving || !hasLocations}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#1664e8] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#0f4ec0] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSaving ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            {editingId
              ? 'Update Schedule in Supabase'
              : 'Save Schedule to Supabase'}
          </button>
        </form>

        {/* Right Column: Live Rule Preview + Saved Table */}
        <div className="space-y-6 xl:col-span-7">
          {/* Live Schedule Interpretation Card */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-bold text-slate-900">
                Rule Preview
              </h2>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-700">
                <Globe className="h-3.5 w-3.5 text-[#1664e8]" />
                {tzValid ? resolvedTimezone : 'Invalid timezone'}
                {campusClock ? ` • ${campusClock}` : ''}
              </span>
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              <div className="rounded-xl border border-slate-100 bg-slate-50 p-3.5">
                <p className="text-xs font-semibold text-slate-500">
                  Attendance Window
                </p>
                <p className="mt-1 font-mono text-sm font-bold text-slate-900">
                  {startTime} – {endTime}
                </p>
                <p className="mt-0.5 text-xs text-slate-500">
                  Duration:{' '}
                  {durationMins !== null
                    ? formatDurationMinutes(durationMins)
                    : 'Invalid range'}
                </p>
              </div>

              <div className="rounded-xl border border-emerald-100 bg-emerald-50/70 p-3.5">
                <p className="text-xs font-semibold text-emerald-700">
                  On-Time Cutoff
                </p>
                <p className="mt-1 font-mono text-sm font-bold text-emerald-900">
                  {lateCutoffLabel ? `${startTime} – ${lateCutoffLabel}` : '—'}
                </p>
                <p className="mt-0.5 text-xs text-emerald-700">
                  +{lateAfterMinutes} min grace period
                </p>
              </div>

              <div className="rounded-xl border border-amber-100 bg-amber-50/70 p-3.5">
                <p className="text-xs font-semibold text-amber-700">
                  After Cutoff
                </p>
                <p className="mt-1 text-sm font-bold text-amber-900">
                  {lateMarkAllowed ? 'Marked Late' : 'Check-In Closed'}
                </p>
                <p className="mt-0.5 text-xs text-amber-700">
                  {lateMarkAllowed && lateCutoffLabel
                    ? `Until ${endTime} local time`
                    : 'Absent if not checked in'}
                </p>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-slate-600">
              <Clock className="h-3.5 w-3.5 text-[#1664e8]" />
              <span>Working days:</span>
              <span className="font-semibold text-slate-900">
                {workingDays.length > 0
                  ? formatWorkingDaysSummary(workingDays)
                  : 'None selected'}
              </span>
            </div>
          </section>

          {/* Saved Schedules Table */}
          <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
            <div className="border-b border-slate-100 px-6 py-4">
              <h2 className="text-base font-bold text-slate-900">
                Saved Schedules ({schedules.length})
              </h2>
              <p className="text-xs text-slate-500">
                Stored in Supabase{' '}
                <code className="font-mono text-slate-700">
                  public.attendance_schedules
                </code>
              </p>
            </div>

            {schedules.length === 0 ? (
              <div className="px-6 py-12 text-center text-sm text-slate-500">
                No attendance schedules saved yet.
                {hasLocations
                  ? ' Configure the window, working days, timezone, and late rules on the left.'
                  : ' Start by adding a campus location in Geofencing.'}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                    <tr>
                      <th className="px-5 py-3">Schedule</th>
                      <th className="px-5 py-3">Campus</th>
                      <th className="px-5 py-3">Window &amp; Days</th>
                      <th className="px-5 py-3">Late Rule</th>
                      <th className="px-5 py-3">Status</th>
                      <th className="px-5 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {schedules.map(item => {
                      const isBusy = busyId === item.id;
                      return (
                        <tr key={item.id} className="hover:bg-slate-50/60">
                          <td className="px-5 py-3.5">
                            <p className="font-semibold text-slate-900">
                              {item.name}
                            </p>
                            <p className="font-mono text-[11px] text-slate-500">
                              {item.timezone}
                            </p>
                          </td>
                          <td className="px-5 py-3.5">
                            <p className="text-slate-800">{item.locationName}</p>
                            {!item.locationActive ? (
                              <p className="text-[11px] font-medium text-amber-600">
                                Location inactive
                              </p>
                            ) : null}
                          </td>
                          <td className="px-5 py-3.5">
                            <p className="font-mono text-xs font-semibold text-slate-800">
                              {item.startTime} – {item.endTime}
                            </p>
                            <p className="text-xs text-slate-500">
                              {formatWorkingDaysSummary(item.workingDays)}
                            </p>
                          </td>
                          <td className="px-5 py-3.5 text-xs text-slate-700">
                            <p className="font-semibold">
                              +{item.lateAfterMinutes}m
                            </p>
                            <p className="text-slate-500">
                              {item.lateMarkAllowed
                                ? 'Mark late'
                                : 'Reject late'}
                            </p>
                          </td>
                          <td className="px-5 py-3.5">
                            <span
                              className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                                item.isActive
                                  ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                                  : 'border-slate-200 bg-slate-50 text-slate-500'
                              }`}
                            >
                              {item.isActive ? 'Active' : 'Inactive'}
                            </span>
                          </td>
                          <td className="px-5 py-3.5">
                            <div className="flex items-center justify-end gap-2">
                              <button
                                type="button"
                                onClick={() => handleEdit(item)}
                                disabled={isBusy}
                                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                                Edit
                              </button>
                              <button
                                type="button"
                                onClick={() => handleToggleActive(item)}
                                disabled={isBusy}
                                className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-[#edf4ff] px-2.5 py-1.5 text-xs font-semibold text-[#1664e8] hover:bg-blue-100 disabled:opacity-50"
                              >
                                <Power className="h-3.5 w-3.5" />
                                {item.isActive ? 'Deactivate' : 'Activate'}
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDelete(item)}
                                disabled={isBusy}
                                aria-label={`Delete ${item.name}`}
                                className="inline-flex items-center rounded-lg border border-red-200 bg-red-50 p-1.5 text-red-600 hover:bg-red-100 disabled:opacity-50"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
