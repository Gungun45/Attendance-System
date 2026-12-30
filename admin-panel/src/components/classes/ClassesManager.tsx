'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState, useTransition } from 'react';
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  Clock,
  Loader2,
  Lock,
  MapPin,
  Pencil,
  Plus,
  Radio,
  Save,
  Trash2,
  Users,
} from 'lucide-react';
import {
  closeAttendanceSessionAction,
  deleteClassAction,
  saveClassAction,
} from '@/app/(protected)/classes/actions';
import {
  formatRemainingCountdown,
  isSessionCurrentlyLive,
  type ClassListItem,
  type ClassLocationOption,
} from '@/lib/classes/types';

export interface ClassesManagerProps {
  initialClasses: ClassListItem[];
  locations: ClassLocationOption[];
}

export function ClassesManager({
  initialClasses,
  locations,
}: ClassesManagerProps) {
  const router = useRouter();
  const [classes, setClasses] = useState<ClassListItem[]>(initialClasses);
  const [nowMs, setNowMs] = useState<number | null>(null);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [department, setDepartment] = useState('');
  const [description, setDescription] = useState('');
  const [locationId, setLocationId] = useState<string>(locations[0]?.id ?? '');
  const [isActive, setIsActive] = useState(true);

  const [isSaving, startSave] = useTransition();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    tone: 'success' | 'error';
    message: string;
  } | null>(null);

  useEffect(() => {
    setClasses(initialClasses);
  }, [initialClasses]);

  useEffect(() => {
    setNowMs(Date.now());
    const timer = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const liveClasses = useMemo(() => {
    if (nowMs === null) {
      return [];
    }
    return classes.filter(
      c =>
        c.activeSession &&
        isSessionCurrentlyLive(
          c.activeSession.status,
          c.activeSession.opensAt,
          c.activeSession.closesAt,
          nowMs,
        ),
    );
  }, [classes, nowMs]);

  const totalEnrollments = useMemo(
    () => classes.reduce((sum, c) => sum + c.enrolledCount, 0),
    [classes],
  );

  const resetForm = () => {
    setEditingId(null);
    setName('');
    setCode('');
    setDepartment('');
    setDescription('');
    setLocationId(locations[0]?.id ?? '');
    setIsActive(true);
    setFeedback(null);
  };

  const handleEdit = (item: ClassListItem) => {
    setEditingId(item.id);
    setName(item.name);
    setCode(item.code);
    setDepartment(item.department ?? '');
    setDescription(item.description ?? '');
    setLocationId(item.locationId ?? '');
    setIsActive(item.isActive);
    setFeedback(null);
  };

  const handleSave = (event: React.FormEvent) => {
    event.preventDefault();
    setFeedback(null);

    startSave(async () => {
      const res = await saveClassAction({
        id: editingId,
        name,
        code,
        department,
        description,
        locationId: locationId || null,
        isActive,
      });

      if (!res.ok || !res.data) {
        setFeedback({
          tone: 'error',
          message: res.error || 'Could not save class.',
        });
        return;
      }

      setFeedback({
        tone: 'success',
        message: editingId
          ? `Updated class "${name}".`
          : `Created class "${name}". Open it to configure its geolocation, enroll students, or open attendance.`,
      });
      resetForm();
      router.refresh();
    });
  };

  const handleCloseLiveSession = async (cls: ClassListItem) => {
    if (!cls.activeSession) {
      return;
    }
    setBusyId(cls.id);
    setFeedback(null);
    const res = await closeAttendanceSessionAction(cls.activeSession.id, cls.id);
    setBusyId(null);
    if (!res.ok) {
      setFeedback({ tone: 'error', message: res.error || 'Close failed.' });
      return;
    }
    setFeedback({
      tone: 'success',
      message: `Closed attendance window for "${cls.name}".`,
    });
    router.refresh();
  };

  const handleDelete = async (cls: ClassListItem) => {
    if (!window.confirm(`Delete class "${cls.name}" (${cls.code})?`)) {
      return;
    }
    setBusyId(cls.id);
    setFeedback(null);
    const res = await deleteClassAction(cls.id);
    setBusyId(null);
    if (!res.ok) {
      setFeedback({ tone: 'error', message: res.error || 'Delete failed.' });
      return;
    }
    setFeedback({ tone: 'success', message: `Deleted "${cls.name}".` });
    router.refresh();
  };

  return (
    <div className="space-y-6">
      {/* KPI Strip */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Total Classes
          </p>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {classes.length}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Attendance Open Now
          </p>
          <p className="mt-2 text-2xl font-bold text-emerald-700">
            {liveClasses.length}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Total Enrollments
          </p>
          <p className="mt-2 text-2xl font-bold text-[#1664e8]">
            {totalEnrollments}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Saved Geolocations
          </p>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {locations.length}
          </p>
        </div>
      </section>

      {/* Live Attendance Open Banner */}
      {liveClasses.length > 0 && nowMs !== null ? (
        <section className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5">
          <div className="mb-3 flex items-center gap-2 text-emerald-900">
            <Radio className="h-4 w-4 animate-pulse text-emerald-600" />
            <h2 className="text-sm font-bold uppercase tracking-wide">
              Attendance Open Right Now ({liveClasses.length})
            </h2>
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            {liveClasses.map(cls => {
              const sess = cls.activeSession!;
              return (
                <div
                  key={cls.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-white px-4 py-3"
                >
                  <div>
                    <Link
                      href={`/classes/${cls.id}`}
                      className="font-semibold text-slate-900 hover:text-[#1664e8]"
                    >
                      {cls.name} ({cls.code})
                    </Link>
                    <p className="text-xs text-slate-600">
                      {sess.title} • {sess.presentCount}/{cls.enrolledCount}{' '}
                      marked present
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-1 font-mono text-xs font-bold text-emerald-800">
                      <Clock className="h-3.5 w-3.5" />
                      {formatRemainingCountdown(sess.closesAt, nowMs)}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCloseLiveSession(cls)}
                      disabled={busyId === cls.id}
                      className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-700 hover:bg-red-100 disabled:opacity-50"
                    >
                      <Lock className="h-3 w-3" />
                      Close
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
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

      <div className="grid gap-6 xl:grid-cols-12">
        {/* Create / Edit Class Form */}
        <form
          onSubmit={handleSave}
          className="h-fit space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs xl:col-span-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">
              {editingId ? 'Edit Class' : 'Create New Class'}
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
              htmlFor="class-name"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600"
            >
              Class Name
            </label>
            <input
              id="class-name"
              type="text"
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="e.g. Data Structures"
              required
              className="w-full rounded-xl border border-slate-200 bg-[#f4f8ff] px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#1664e8] focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="class-code"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600"
              >
                Class Code
              </label>
              <input
                id="class-code"
                type="text"
                value={code}
                onChange={e => setCode(e.target.value)}
                placeholder="CSE-301"
                required
                className="w-full rounded-xl border border-slate-200 bg-[#f4f8ff] px-3 py-2.5 font-mono text-sm uppercase text-slate-900 focus:border-[#1664e8] focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100"
              />
            </div>
            <div>
              <label
                htmlFor="class-dept"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600"
              >
                Department
              </label>
              <input
                id="class-dept"
                type="text"
                value={department}
                onChange={e => setDepartment(e.target.value)}
                placeholder="CSE"
                className="w-full rounded-xl border border-slate-200 bg-[#f4f8ff] px-3 py-2.5 text-sm text-slate-900 focus:border-[#1664e8] focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="class-location"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600"
            >
              Classroom Geolocation
            </label>
            <select
              id="class-location"
              value={locationId}
              onChange={e => setLocationId(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-[#f4f8ff] px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#1664e8] focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100"
            >
              <option value="">Set custom map location later</option>
              {locations.map(loc => (
                <option key={loc.id} value={loc.id}>
                  {loc.name} ({loc.radiusMeters}m)
                </option>
              ))}
            </select>
            <p className="mt-1 text-[11px] text-slate-500">
              You can also drop a pin directly on the map inside the class page.
            </p>
          </div>

          <div>
            <label
              htmlFor="class-desc"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600"
            >
              Description (optional)
            </label>
            <textarea
              id="class-desc"
              rows={2}
              value={description}
              onChange={e => setDescription(e.target.value)}
              placeholder="Room number, semester, or batch notes"
              className="w-full rounded-xl border border-slate-200 bg-[#f4f8ff] px-3.5 py-2 text-sm text-slate-900 focus:border-[#1664e8] focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100"
            />
          </div>

          <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5">
            <span className="text-sm font-semibold text-slate-800">
              Active Class
            </span>
            <input
              type="checkbox"
              checked={isActive}
              onChange={e => setIsActive(e.target.checked)}
              className="h-4 w-4 accent-[#1664e8]"
            />
          </label>

          <button
            type="submit"
            disabled={isSaving}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#1664e8] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#0f4ec0] disabled:opacity-60"
          >
            {isSaving ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            {editingId ? 'Update Class' : 'Create Class'}
          </button>
        </form>

        {/* Classes List */}
        <section className="space-y-4 xl:col-span-8">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
              <BookOpen className="h-4 w-4 text-[#1664e8]" />
              All Classes ({classes.length})
            </h2>
          </div>

          {classes.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white px-6 py-14 text-center text-sm text-slate-500 shadow-xs">
              No classes created yet. Create your first class on the left, set
              its classroom geolocation, enroll students, and open timed
              attendance windows.
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {classes.map(cls => {
                const isLive =
                  nowMs !== null &&
                  cls.activeSession !== null &&
                  isSessionCurrentlyLive(
                    cls.activeSession.status,
                    cls.activeSession.opensAt,
                    cls.activeSession.closesAt,
                    nowMs,
                  );

                return (
                  <article
                    key={cls.id}
                    className={`flex flex-col justify-between rounded-2xl border bg-white p-5 shadow-xs transition hover:border-blue-200 ${
                      isLive ? 'border-emerald-300' : 'border-slate-200'
                    }`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span className="font-mono text-xs font-bold text-[#1664e8]">
                            {cls.code}
                            {cls.department ? ` • ${cls.department}` : ''}
                          </span>
                          <h3 className="mt-0.5 text-lg font-bold text-slate-900">
                            <Link
                              href={`/classes/${cls.id}`}
                              className="hover:text-[#1664e8]"
                            >
                              {cls.name}
                            </Link>
                          </h3>
                        </div>
                        <span
                          className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                            isLive
                              ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                              : cls.isActive
                                ? 'border-slate-200 bg-slate-50 text-slate-600'
                                : 'border-red-200 bg-red-50 text-red-700'
                          }`}
                        >
                          {isLive
                            ? `OPEN (${formatRemainingCountdown(cls.activeSession!.closesAt, nowMs!)})`
                            : cls.isActive
                              ? 'Closed'
                              : 'Inactive'}
                        </span>
                      </div>

                      {cls.description ? (
                        <p className="mt-1.5 text-xs text-slate-500">
                          {cls.description}
                        </p>
                      ) : null}

                      <div className="mt-4 space-y-1.5 text-xs text-slate-600">
                        <p className="flex items-center gap-1.5">
                          <MapPin className="h-3.5 w-3.5 text-[#1664e8]" />
                          {cls.locationName ? (
                            <span>
                              <strong className="text-slate-800">
                                {cls.locationName}
                              </strong>{' '}
                              ({cls.locationRadiusMeters}m radius)
                            </span>
                          ) : (
                            <span className="font-medium text-amber-600">
                              No geolocation set yet
                            </span>
                          )}
                        </p>
                        <p className="flex items-center gap-1.5">
                          <Users className="h-3.5 w-3.5 text-[#1664e8]" />
                          <span>{cls.enrolledCount} students enrolled</span>
                        </p>
                      </div>
                    </div>

                    <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3.5">
                      <Link
                        href={`/classes/${cls.id}`}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[#1664e8] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#0f4ec0]"
                      >
                        <Clock className="h-3.5 w-3.5" />
                        {isLive ? 'Manage Live Window' : 'Open / Manage Class'}
                      </Link>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleEdit(cls)}
                          className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50"
                          aria-label={`Edit ${cls.name}`}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(cls)}
                          disabled={busyId === cls.id}
                          className="rounded-lg border border-red-200 bg-red-50 p-1.5 text-red-600 hover:bg-red-100 disabled:opacity-50"
                          aria-label={`Delete ${cls.name}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
