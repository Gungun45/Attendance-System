'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  Loader2,
  RotateCcw,
  ScanFace,
  Search,
  ShieldCheck,
  ShieldAlert,
} from 'lucide-react';
import { updateStudentFaceStatusAction } from '@/app/(protected)/students/actions';
import type { FaceRegistryItem } from '@/lib/faces/types';
import { getStudentFaceBadge } from '@/lib/students/types';
import type { FaceRegistrationStatus } from '@/lib/supabase/types';

export interface FacesManagerProps {
  initialItems: FaceRegistryItem[];
}

function formatDate(iso: string | null): string {
  if (!iso) {
    return '—';
  }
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

export function FacesManager({ initialItems }: FacesManagerProps) {
  const [items, setItems] = useState<FaceRegistryItem[]>(initialItems);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<
    'all' | 'registered' | 'pending_verification' | 'not_registered' | 'failures'
  >('all');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    tone: 'success' | 'error';
    message: string;
  } | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter(item => {
      if (filter === 'failures' && item.failureCount === 0) {
        return false;
      }
      if (
        filter !== 'all' &&
        filter !== 'failures' &&
        item.faceStatus !== filter
      ) {
        return false;
      }
      if (!q) {
        return true;
      }
      return (
        item.fullName.toLowerCase().includes(q) ||
        item.studentCode.toLowerCase().includes(q)
      );
    });
  }, [items, search, filter]);

  const stats = useMemo(() => {
    const registered = items.filter(i => i.faceStatus === 'registered').length;
    const pending = items.filter(
      i => i.faceStatus === 'pending_verification',
    ).length;
    const failures = items.reduce((sum, i) => sum + i.failureCount, 0);
    const profiles = items.filter(i => i.hasBiometricProfile).length;
    return { registered, pending, failures, profiles };
  }, [items]);

  const handleSetStatus = async (
    item: FaceRegistryItem,
    nextStatus: FaceRegistrationStatus,
  ) => {
    setBusyId(item.studentId);
    setFeedback(null);
    const res = await updateStudentFaceStatusAction(item.studentId, nextStatus);
    setBusyId(null);

    if (!res.ok) {
      setFeedback({
        tone: 'error',
        message: res.error || 'Could not update face registration status.',
      });
      return;
    }

    setItems(prev =>
      prev.map(row =>
        row.studentId === item.studentId
          ? { ...row, faceStatus: nextStatus }
          : row,
      ),
    );
    setFeedback({
      tone: 'success',
      message: `${item.fullName} face status updated to ${
        nextStatus === 'registered' ? 'Verified' : 'Not Registered'
      }.`,
    });
  };

  return (
    <div className="space-y-6">
      {/* Security Guarantee Banner */}
      <section className="flex items-start gap-3 rounded-2xl border border-blue-200 bg-[#edf4ff] p-4 text-sm text-slate-800">
        <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-[#1664e8]" />
        <div>
          <p className="font-semibold text-slate-900">
            Biometric Privacy Enforcement Active
          </p>
          <p className="mt-0.5 text-xs text-slate-600">
            Raw facial embeddings (
            <code className="font-mono font-semibold">
              face_profiles.encrypted_embedding
            </code>
            ) and encryption keys are revoked at the Postgres column level and
            are never exposed in this dashboard—even to admin accounts.
          </p>
        </div>
      </section>

      {/* KPI Strip */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Verified Students
          </p>
          <p className="mt-2 text-2xl font-bold text-emerald-700">
            {stats.registered}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Pending Review
          </p>
          <p className="mt-2 text-2xl font-bold text-[#1664e8]">
            {stats.pending}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Verification Failures
          </p>
          <p className="mt-2 text-2xl font-bold text-red-600">
            {stats.failures}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Stored Embeddings
          </p>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {stats.profiles}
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

      {/* Filters */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="flex flex-wrap gap-3">
          <div className="relative min-w-[220px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search student name or Student ID..."
              className="w-full rounded-xl border border-slate-200 bg-[#f4f8ff] py-2.5 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#1664e8] focus:bg-white focus:outline-none"
            />
          </div>
          <select
            value={filter}
            onChange={e =>
              setFilter(
                e.target.value as
                  | 'all'
                  | 'registered'
                  | 'pending_verification'
                  | 'not_registered'
                  | 'failures',
              )
            }
            aria-label="Filter face registrations"
            className="rounded-xl border border-slate-200 bg-[#f4f8ff] px-3.5 py-2.5 text-sm text-slate-800 focus:border-[#1664e8] focus:bg-white focus:outline-none"
          >
            <option value="all">All Students</option>
            <option value="registered">Verified Only</option>
            <option value="pending_verification">Pending Review</option>
            <option value="not_registered">Not Registered</option>
            <option value="failures">With Verification Failures</option>
          </select>
        </div>
      </section>

      {/* Registry Table */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div className="flex items-center gap-2">
            <ScanFace className="h-4 w-4 text-[#1664e8]" />
            <h2 className="text-base font-bold text-slate-900">
              Face Registration Status ({filtered.length})
            </h2>
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="px-6 py-12 text-center text-sm text-slate-500">
            No students match the selected filter.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-3">Student</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3">Profile Source</th>
                  <th className="px-5 py-3">Registered</th>
                  <th className="px-5 py-3">Scans / Failures</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map(item => {
                  const badge = getStudentFaceBadge(item.faceStatus);
                  const isBusy = busyId === item.studentId;
                  return (
                    <tr key={item.studentId} className="hover:bg-slate-50/60">
                      <td className="px-5 py-3.5">
                        <Link
                          href={`/students/${item.studentId}`}
                          className="font-semibold text-slate-900 hover:text-[#1664e8]"
                        >
                          {item.fullName}
                        </Link>
                        <p className="font-mono text-xs text-slate-500">
                          {item.studentCode}
                          {item.department ? ` • ${item.department}` : ''}
                        </p>
                      </td>
                      <td className="px-5 py-3.5">
                        <span
                          className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${badge.className}`}
                        >
                          {badge.label}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-xs text-slate-600">
                        {item.hasBiometricProfile
                          ? `Biometric (${item.modelVersion ?? 'encrypted'})`
                          : item.registrationDate
                            ? 'ML Kit Metadata'
                            : 'None'}
                      </td>
                      <td className="px-5 py-3.5 text-xs text-slate-600">
                        {formatDate(item.registrationDate)}
                      </td>
                      <td className="px-5 py-3.5 text-xs">
                        <span className="font-semibold text-slate-800">
                          {item.totalScans} scans
                        </span>
                        {item.failureCount > 0 ? (
                          <span className="ml-2 rounded-full border border-red-200 bg-red-50 px-2 py-0.5 font-semibold text-red-700">
                            {item.failureCount} failed
                          </span>
                        ) : (
                          <span className="ml-2 text-slate-400">0 failed</span>
                        )}
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center justify-end gap-2">
                          <Link
                            href={`/students/${item.studentId}`}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            History
                          </Link>
                          {item.faceStatus !== 'registered' ? (
                            <button
                              type="button"
                              onClick={() =>
                                handleSetStatus(item, 'registered')
                              }
                              disabled={isBusy}
                              className="inline-flex items-center gap-1 rounded-lg bg-[#1664e8] px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-[#0f4ec0] disabled:opacity-50"
                            >
                              {isBusy ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <ShieldCheck className="h-3.5 w-3.5" />
                              )}
                              Approve
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() =>
                                handleSetStatus(item, 'not_registered')
                              }
                              disabled={isBusy}
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                            >
                              {isBusy ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <RotateCcw className="h-3.5 w-3.5" />
                              )}
                              Reset
                            </button>
                          )}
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
