'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  Loader2,
  Power,
  Search,
  Users,
} from 'lucide-react';
import { toggleStudentActiveAction } from '@/app/(protected)/students/actions';
import {
  getStudentFaceBadge,
  getStudentInitials,
  type StudentListItem,
} from '@/lib/students/types';

export interface StudentsManagerProps {
  initialStudents: StudentListItem[];
}

function formatDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) {
    return '—';
  }
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function StudentsManager({ initialStudents }: StudentsManagerProps) {
  const [students, setStudents] = useState<StudentListItem[]>(initialStudents);
  const [search, setSearch] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    tone: 'success' | 'error';
    message: string;
  } | null>(null);

  const departments = useMemo(() => {
    const set = new Set<string>();
    for (const s of students) {
      if (s.department?.trim()) {
        set.add(s.department.trim());
      }
    }
    return [...set].sort((a, b) => a.localeCompare(b));
  }, [students]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return students.filter(s => {
      if (departmentFilter !== 'all' && (s.department ?? '') !== departmentFilter) {
        return false;
      }
      if (statusFilter === 'active' && !s.isActive) {
        return false;
      }
      if (statusFilter === 'inactive' && s.isActive) {
        return false;
      }
      if (!q) {
        return true;
      }
      return (
        s.fullName.toLowerCase().includes(q) ||
        s.studentCode.toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q)
      );
    });
  }, [students, search, departmentFilter, statusFilter]);

  const stats = useMemo(() => {
    const active = students.filter(s => s.isActive).length;
    const faceReady = students.filter(
      s => s.faceRegistrationStatus === 'registered',
    ).length;
    const pendingFace = students.filter(
      s => s.faceRegistrationStatus === 'pending_verification',
    ).length;
    return { total: students.length, active, inactive: students.length - active, faceReady, pendingFace };
  }, [students]);

  const handleToggleActive = async (student: StudentListItem) => {
    const nextActive = !student.isActive;
    setBusyId(student.id);
    setFeedback(null);
    const res = await toggleStudentActiveAction(student.id, nextActive);
    setBusyId(null);

    if (!res.ok) {
      setFeedback({
        tone: 'error',
        message: res.error || 'Could not update student status.',
      });
      return;
    }

    setStudents(prev =>
      prev.map(row =>
        row.id === student.id ? { ...row, isActive: nextActive } : row,
      ),
    );
    setFeedback({
      tone: 'success',
      message: `${student.fullName} is now ${nextActive ? 'Active' : 'Deactivated'}.`,
    });
  };

  return (
    <div className="space-y-6">
      {/* KPI Strip */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Total Students
          </p>
          <p className="mt-2 text-2xl font-bold text-slate-900">{stats.total}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Active Accounts
          </p>
          <p className="mt-2 text-2xl font-bold text-emerald-700">{stats.active}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Inactive Accounts
          </p>
          <p className="mt-2 text-2xl font-bold text-slate-600">{stats.inactive}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Face Verified / Pending
          </p>
          <p className="mt-2 text-2xl font-bold text-[#1664e8]">
            {stats.faceReady}{' '}
            <span className="text-sm font-semibold text-slate-500">
              / {stats.pendingFace}
            </span>
          </p>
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

      {/* Filter Bar */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="flex flex-wrap gap-3">
          <div className="relative min-w-[220px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search by name, Student ID, or email..."
              className="w-full rounded-xl border border-slate-200 bg-[#f4f8ff] py-2.5 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#1664e8] focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100"
            />
          </div>

          <select
            value={departmentFilter}
            onChange={e => setDepartmentFilter(e.target.value)}
            aria-label="Filter by department"
            className="rounded-xl border border-slate-200 bg-[#f4f8ff] px-3.5 py-2.5 text-sm text-slate-800 focus:border-[#1664e8] focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100"
          >
            <option value="all">All Departments</option>
            {departments.map(dept => (
              <option key={dept} value={dept}>
                {dept}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={e =>
              setStatusFilter(e.target.value as 'all' | 'active' | 'inactive')
            }
            aria-label="Filter by account status"
            className="rounded-xl border border-slate-200 bg-[#f4f8ff] px-3.5 py-2.5 text-sm text-slate-800 focus:border-[#1664e8] focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100"
          >
            <option value="all">All Statuses</option>
            <option value="active">Active Only</option>
            <option value="inactive">Inactive Only</option>
          </select>
        </div>
      </section>

      {/* Table */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-[#1664e8]" />
            <h2 className="text-base font-bold text-slate-900">
              Students ({filtered.length})
            </h2>
          </div>
          <p className="text-xs text-slate-500">
            Showing {filtered.length} of {students.length}
          </p>
        </div>

        {filtered.length === 0 ? (
          <div className="px-6 py-12 text-center text-sm text-slate-500">
            No students match the current search or filters.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-6 py-3">Student</th>
                  <th className="px-6 py-3">Student ID</th>
                  <th className="px-6 py-3">Department &amp; Course</th>
                  <th className="px-6 py-3">Attendance</th>
                  <th className="px-6 py-3">Face Status</th>
                  <th className="px-6 py-3">Account</th>
                  <th className="px-6 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map(student => {
                  const faceBadge = getStudentFaceBadge(
                    student.faceRegistrationStatus,
                  );
                  const isBusy = busyId === student.id;
                  return (
                    <tr key={student.id} className="hover:bg-slate-50/60">
                      <td className="px-6 py-3.5">
                        <Link
                          href={`/students/${student.id}`}
                          className="group flex items-center gap-3"
                        >
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#edf4ff] text-xs font-bold text-[#1664e8]">
                            {getStudentInitials(student.fullName)}
                          </div>
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-slate-900 group-hover:text-[#1664e8]">
                              {student.fullName}
                            </p>
                            <p className="truncate text-xs text-slate-500">
                              {student.email}
                            </p>
                          </div>
                        </Link>
                      </td>
                      <td className="px-6 py-3.5 font-mono text-xs font-semibold text-slate-800">
                        {student.studentCode}
                      </td>
                      <td className="px-6 py-3.5">
                        <p className="text-slate-800">
                          {student.department ?? '—'}
                        </p>
                        <p className="text-xs text-slate-500">
                          {student.course ?? '—'}
                          {student.enrolledClassCount > 0
                            ? ` • ${student.enrolledClassCount} classes`
                            : ''}
                        </p>
                      </td>
                      <td className="px-6 py-3.5">
                        <Link
                          href={`/students/${student.id}`}
                          className="inline-flex flex-col text-xs hover:text-[#1664e8]"
                        >
                          <span className="font-semibold text-slate-900">
                            {student.presentCount}P / {student.absentCount}A
                          </span>
                          <span className="text-[#1664e8]">
                            {student.presentCount + student.absentCount > 0
                              ? `${Math.round((student.presentCount / (student.presentCount + student.absentCount)) * 100)}% • View →`
                              : `Joined ${formatDate(student.createdAt)} →`}
                          </span>
                        </Link>
                      </td>
                      <td className="px-6 py-3.5">
                        <span
                          className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${faceBadge.className}`}
                        >
                          {faceBadge.label}
                        </span>
                      </td>
                      <td className="px-6 py-3.5">
                        <span
                          className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                            student.isActive
                              ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                              : 'border-red-200 bg-red-50 text-red-700'
                          }`}
                        >
                          {student.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="px-6 py-3.5">
                        <div className="flex items-center justify-end gap-2">
                          <Link
                            href={`/students/${student.id}`}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            Details
                          </Link>
                          <button
                            type="button"
                            onClick={() => handleToggleActive(student)}
                            disabled={isBusy}
                            className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition disabled:opacity-50 ${
                              student.isActive
                                ? 'border-amber-200 bg-amber-50 text-amber-700 hover:bg-amber-100'
                                : 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                            }`}
                          >
                            {isBusy ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <Power className="h-3.5 w-3.5" />
                            )}
                            {student.isActive ? 'Deactivate' : 'Activate'}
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
  );
}
