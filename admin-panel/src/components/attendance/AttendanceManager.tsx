'use client';

import Link from 'next/link';
import { useMemo, useState, useTransition } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Download,
  Loader2,
  MapPin,
  Plus,
  ScanFace,
  Search,
  UserX,
} from 'lucide-react';
import { adminUpsertAttendanceAction } from '@/app/(protected)/attendance/actions';
import {
  escapeCsvCell,
  type AttendanceManagementItem,
  type ClassFilterOption,
  type StudentOption,
} from '@/lib/attendance/types';
import type { AttendanceStatus } from '@/lib/supabase/types';

export interface AttendanceManagerProps {
  initialRecords: AttendanceManagementItem[];
  students: StudentOption[];
  classes: ClassFilterOption[];
  initialClassId?: string;
  initialSessionId?: string;
  todayDateKey: string;
}

function formatTime(iso: string | null): string {
  if (!iso) {
    return '—';
  }
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) {
    return '—';
  }
  return d.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function AttendanceManager({
  initialRecords,
  students,
  classes,
  initialClassId = 'all',
  initialSessionId = '',
  todayDateKey,
}: AttendanceManagerProps) {
  const [records, setRecords] =
    useState<AttendanceManagementItem[]>(initialRecords);
  const [dateFilter, setDateFilter] = useState('');
  const [classFilter, setClassFilter] = useState(initialClassId);
  const [sessionFilter, setSessionFilter] = useState(initialSessionId);
  const [departmentFilter, setDepartmentFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState<
    'all' | 'present' | 'late' | 'absent'
  >('all');
  const [search, setSearch] = useState('');

  const [manualStudentUuid, setManualStudentUuid] = useState(
    students[0]?.id ?? '',
  );
  const [manualClassId, setManualClassId] = useState(
    initialClassId !== 'all' ? initialClassId : '',
  );
  const [manualDate, setManualDate] = useState(todayDateKey);
  const [manualStatus, setManualStatus] = useState<AttendanceStatus>('present');
  const [isSubmitting, startSubmit] = useTransition();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    tone: 'success' | 'error';
    message: string;
  } | null>(null);

  const departments = useMemo(() => {
    const set = new Set<string>();
    for (const r of records) {
      if (r.department?.trim()) {
        set.add(r.department.trim());
      }
    }
    return [...set].sort((a, b) => a.localeCompare(b));
  }, [records]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return records.filter(row => {
      if (dateFilter && row.attendanceDate !== dateFilter) {
        return false;
      }
      if (classFilter !== 'all' && (row.classId ?? '') !== classFilter) {
        return false;
      }
      if (sessionFilter && (row.sessionId ?? '') !== sessionFilter) {
        return false;
      }
      if (
        departmentFilter !== 'all' &&
        (row.department ?? '') !== departmentFilter
      ) {
        return false;
      }
      if (statusFilter === 'present' && row.status !== 'present') {
        return false;
      }
      if (
        statusFilter === 'late' &&
        !(row.status === 'present' && row.isLate)
      ) {
        return false;
      }
      if (statusFilter === 'absent' && row.status !== 'absent') {
        return false;
      }
      if (!q) {
        return true;
      }
      return (
        row.studentName.toLowerCase().includes(q) ||
        row.studentCode.toLowerCase().includes(q)
      );
    });
  }, [records, dateFilter, classFilter, sessionFilter, departmentFilter, statusFilter, search]);

  const stats = useMemo(() => {
    const total = filtered.length;
    const present = filtered.filter(r => r.status === 'present').length;
    const late = filtered.filter(r => r.status === 'present' && r.isLate).length;
    const absent = filtered.filter(r => r.status === 'absent').length;
    const rate = total > 0 ? Math.round((present / total) * 1000) / 10 : 0;
    return { total, present, late, absent, rate };
  }, [filtered]);

  const upsertLocalRecord = (saved: AttendanceManagementItem) => {
    setRecords(prev => {
      const idx = prev.findIndex(item => item.id === saved.id);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = saved;
        return next;
      }
      return [saved, ...prev].sort((a, b) =>
        b.attendanceDate.localeCompare(a.attendanceDate),
      );
    });
  };

  const handleToggleRowStatus = async (row: AttendanceManagementItem) => {
    const nextStatus: AttendanceStatus =
      row.status === 'present' ? 'absent' : 'present';
    setBusyId(row.id);
    setFeedback(null);
    const res = await adminUpsertAttendanceAction({
      recordId: row.id,
      studentUuid: row.studentUuid,
      classId: row.classId,
      attendanceDate: row.attendanceDate,
      status: nextStatus,
    });
    setBusyId(null);

    if (!res.ok || !res.data) {
      setFeedback({
        tone: 'error',
        message: res.error || 'Could not update attendance status.',
      });
      return;
    }

    upsertLocalRecord(res.data);
    setFeedback({
      tone: 'success',
      message: `Marked ${row.studentName} as ${nextStatus} for ${row.attendanceDate}.`,
    });
  };

  const handleManualSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    setFeedback(null);
    startSubmit(async () => {
      const res = await adminUpsertAttendanceAction({
        studentUuid: manualStudentUuid,
        classId: manualClassId || null,
        attendanceDate: manualDate,
        status: manualStatus,
      });
      if (!res.ok || !res.data) {
        setFeedback({
          tone: 'error',
          message: res.error || 'Could not save attendance override.',
        });
        return;
      }
      upsertLocalRecord(res.data);
      setFeedback({
        tone: 'success',
        message: `Saved ${res.data.studentName} as ${res.data.status} for ${res.data.attendanceDate}.`,
      });
    });
  };

  const handleExportCsv = () => {
    const headers = [
      'Student Name',
      'Student ID',
      'Department',
      'Class',
      'Date',
      'Check-In Time',
      'Location Verified',
      'Campus',
      'Distance (m)',
      'Face Verified',
      'Liveness Verified',
      'Late',
      'Status',
    ];
    const lines = [
      headers.map(escapeCsvCell).join(','),
      ...filtered.map(row =>
        [
          row.studentName,
          row.studentCode,
          row.department ?? '',
          row.className ?? 'General',
          row.attendanceDate,
          row.checkInTime ?? '',
          row.locationId ? 'Yes' : 'No',
          row.locationName ?? '',
          row.distanceMeters ?? '',
          row.faceVerified ? 'Yes' : 'No',
          row.livenessVerified ? 'Yes' : 'No',
          row.isLate ? 'Yes' : 'No',
          row.status,
        ]
          .map(escapeCsvCell)
          .join(','),
      ),
    ];

    const blob = new Blob([lines.join('\n')], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `facesync-attendance-${dateFilter || 'all'}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* KPI Strip */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Filtered Records
          </p>
          <p className="mt-2 text-2xl font-bold text-slate-900">{stats.total}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Present (incl. Late)
          </p>
          <p className="mt-2 text-2xl font-bold text-emerald-700">
            {stats.present}{' '}
            <span className="text-sm font-semibold text-amber-600">
              ({stats.late} late)
            </span>
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Absent
          </p>
          <p className="mt-2 text-2xl font-bold text-red-600">{stats.absent}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Present Rate
          </p>
          <p className="mt-2 text-2xl font-bold text-[#1664e8]">{stats.rate}%</p>
        </div>
      </section>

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

      {/* Admin Override Form */}
      {students.length > 0 ? (
        <form
          onSubmit={handleManualSubmit}
          className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
        >
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Admin Record Override
              </h2>
              <p className="text-xs text-slate-500">
                Students cannot alter attendance status directly. Only admins or
                the verified server Edge Function can write records.
              </p>
            </div>
          </div>
          <div className="grid gap-3 md:grid-cols-12">
            <select
              value={manualStudentUuid}
              onChange={e => setManualStudentUuid(e.target.value)}
              aria-label="Select student"
              className="rounded-xl border border-slate-200 bg-[#f4f8ff] px-3 py-2.5 text-sm text-slate-800 focus:border-[#1664e8] focus:bg-white focus:outline-none md:col-span-4"
            >
              {students.map(s => (
                <option key={s.id} value={s.id}>
                  {s.fullName} ({s.studentCode})
                </option>
              ))}
            </select>
            <select
              value={manualClassId}
              onChange={e => setManualClassId(e.target.value)}
              aria-label="Select class"
              className="rounded-xl border border-slate-200 bg-[#f4f8ff] px-3 py-2.5 text-sm text-slate-800 focus:border-[#1664e8] focus:bg-white focus:outline-none md:col-span-3"
            >
              <option value="">General (no class)</option>
              {classes.map(c => (
                <option key={c.id} value={c.id}>
                  {c.code} — {c.name}
                </option>
              ))}
            </select>
            <input
              type="date"
              value={manualDate}
              onChange={e => setManualDate(e.target.value)}
              required
              className="rounded-xl border border-slate-200 bg-[#f4f8ff] px-3 py-2.5 text-sm text-slate-800 focus:border-[#1664e8] focus:bg-white focus:outline-none md:col-span-2"
            />
            <select
              value={manualStatus}
              onChange={e => setManualStatus(e.target.value as AttendanceStatus)}
              aria-label="Select attendance status"
              className="rounded-xl border border-slate-200 bg-[#f4f8ff] px-3 py-2.5 text-sm text-slate-800 focus:border-[#1664e8] focus:bg-white focus:outline-none md:col-span-2"
            >
              <option value="present">Present</option>
              <option value="absent">Absent</option>
            </select>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#1664e8] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#0f4ec0] disabled:opacity-60 md:col-span-1"
            >
              {isSubmitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Plus className="h-4 w-4" />
              )}
              Save
            </button>
          </div>
        </form>
      ) : null}

      {/* Filter Bar */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="flex flex-wrap gap-3">
          <div className="relative min-w-[200px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search student name or ID..."
              className="w-full rounded-xl border border-slate-200 bg-[#f4f8ff] py-2.5 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#1664e8] focus:bg-white focus:outline-none"
            />
          </div>

          <input
            type="date"
            value={dateFilter}
            onChange={e => setDateFilter(e.target.value)}
            aria-label="Filter by date"
            className="rounded-xl border border-slate-200 bg-[#f4f8ff] px-3 py-2.5 text-sm text-slate-800 focus:border-[#1664e8] focus:bg-white focus:outline-none"
          />

          <button
            type="button"
            onClick={() => setDateFilter(dateFilter === todayDateKey ? '' : todayDateKey)}
            className={`rounded-xl border px-3 py-2.5 text-xs font-semibold transition ${
              dateFilter === todayDateKey
                ? 'border-[#1664e8] bg-[#edf4ff] text-[#1664e8]'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            {dateFilter === todayDateKey ? 'All Dates' : 'Today'}
          </button>

          <select
            value={classFilter}
            onChange={e => {
              setClassFilter(e.target.value);
              setSessionFilter('');
            }}
            aria-label="Filter by class"
            className="rounded-xl border border-slate-200 bg-[#f4f8ff] px-3 py-2.5 text-sm text-slate-800 focus:border-[#1664e8] focus:bg-white focus:outline-none"
          >
            <option value="all">All Classes</option>
            {classes.map(c => (
              <option key={c.id} value={c.id}>
                {c.code} — {c.name}
              </option>
            ))}
          </select>

          <select
            value={departmentFilter}
            onChange={e => setDepartmentFilter(e.target.value)}
            aria-label="Filter by department"
            className="rounded-xl border border-slate-200 bg-[#f4f8ff] px-3 py-2.5 text-sm text-slate-800 focus:border-[#1664e8] focus:bg-white focus:outline-none"
          >
            <option value="all">All Departments</option>
            {departments.map(d => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={e =>
              setStatusFilter(
                e.target.value as 'all' | 'present' | 'late' | 'absent',
              )
            }
            aria-label="Filter by status"
            className="rounded-xl border border-slate-200 bg-[#f4f8ff] px-3 py-2.5 text-sm text-slate-800 focus:border-[#1664e8] focus:bg-white focus:outline-none"
          >
            <option value="all">All Statuses</option>
            <option value="present">Present</option>
            <option value="late">Late Only</option>
            <option value="absent">Absent</option>
          </select>

          <button
            type="button"
            onClick={handleExportCsv}
            disabled={filtered.length === 0}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </button>
        </div>
      </section>

      {/* Table */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div className="flex items-center gap-2">
            <ClipboardCheck className="h-4 w-4 text-[#1664e8]" />
            <h2 className="text-base font-bold text-slate-900">
              Attendance Log ({filtered.length})
            </h2>
          </div>
          <p className="text-xs text-slate-500">
            Showing {filtered.length} of {records.length}
          </p>
        </div>

        {filtered.length === 0 ? (
          <div className="px-6 py-12 text-center text-sm text-slate-500">
            No attendance records match the current filters.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-3">Student</th>
                  <th className="px-5 py-3">Class</th>
                  <th className="px-5 py-3">Date &amp; Time</th>
                  <th className="px-5 py-3">Location</th>
                  <th className="px-5 py-3">Face Check</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Admin Override</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map(row => {
                  const isBusy = busyId === row.id;
                  return (
                    <tr key={row.id} className="hover:bg-slate-50/60">
                      <td className="px-5 py-3.5">
                        <Link
                          href={`/students/${row.studentUuid}`}
                          className="font-semibold text-slate-900 hover:text-[#1664e8]"
                        >
                          {row.studentName}
                        </Link>
                        <p className="text-xs text-slate-500">
                          {row.studentCode}
                          {row.department ? ` • ${row.department}` : ''}
                        </p>
                      </td>
                      <td className="px-5 py-3.5 text-xs text-slate-700">
                        {row.classId && row.className ? (
                          <Link
                            href={`/classes/${row.classId}`}
                            className="font-semibold text-[#1664e8] hover:underline"
                          >
                            {row.className}
                          </Link>
                        ) : (
                          <span className="text-slate-400">General</span>
                        )}
                      </td>
                      <td className="px-5 py-3.5">
                        <p className="font-mono text-xs font-semibold text-slate-800">
                          {row.attendanceDate}
                        </p>
                        <p className="text-xs text-slate-500">
                          {formatTime(row.checkInTime)}
                        </p>
                      </td>
                      <td className="px-5 py-3.5">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${
                            row.locationId
                              ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                              : 'border-slate-200 bg-slate-50 text-slate-500'
                          }`}
                        >
                          <MapPin className="h-3 w-3" />
                          {row.locationId
                            ? `${row.locationName ?? 'Campus'}${row.distanceMeters !== null ? ` (${row.distanceMeters}m)` : ''}`
                            : 'Not Verified'}
                        </span>
                      </td>
                      <td className="px-5 py-3.5">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${
                            row.faceVerified
                              ? 'border-blue-200 bg-[#edf4ff] text-[#1664e8]'
                              : 'border-slate-200 bg-slate-50 text-slate-500'
                          }`}
                        >
                          <ScanFace className="h-3 w-3" />
                          {row.faceVerified
                            ? row.livenessVerified
                              ? 'Face + Liveness'
                              : 'Face OK'
                            : 'Unverified'}
                        </span>
                      </td>
                      <td className="px-5 py-3.5">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                            row.status === 'present'
                              ? row.isLate
                                ? 'border-amber-200 bg-amber-50 text-amber-700'
                                : 'border-emerald-200 bg-emerald-50 text-emerald-700'
                              : 'border-red-200 bg-red-50 text-red-700'
                          }`}
                        >
                          {row.status === 'present' ? (
                            row.isLate ? (
                              <Clock className="h-3.5 w-3.5" />
                            ) : (
                              <CheckCircle2 className="h-3.5 w-3.5" />
                            )
                          ) : (
                            <UserX className="h-3.5 w-3.5" />
                          )}
                          {row.status === 'present'
                            ? row.isLate
                              ? 'Late'
                              : 'Present'
                            : 'Absent'}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => handleToggleRowStatus(row)}
                          disabled={isBusy}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                        >
                          {isBusy ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : null}
                          Mark {row.status === 'present' ? 'Absent' : 'Present'}
                        </button>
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
  );
}
