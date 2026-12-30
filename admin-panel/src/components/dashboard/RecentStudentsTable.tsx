import Link from 'next/link';
import type { RecentStudentItem } from '@/lib/dashboard/getDashboardData';
import type { FaceRegistrationStatus } from '@/lib/supabase/types';

export interface RecentStudentsTableProps {
  items: RecentStudentItem[];
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) {
    return 'ST';
  }
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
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

function faceBadge(status: FaceRegistrationStatus): {
  label: string;
  className: string;
} {
  switch (status) {
    case 'registered':
      return {
        label: 'Registered',
        className: 'border-emerald-200 bg-emerald-50 text-emerald-700',
      };
    case 'pending_verification':
      return {
        label: 'Scan Saved',
        className: 'border-blue-200 bg-[#edf4ff] text-[#1664e8]',
      };
    default:
      return {
        label: 'Not Registered',
        className: 'border-slate-200 bg-slate-50 text-slate-600',
      };
  }
}

export function RecentStudentsTable({ items }: RecentStudentsTableProps) {
  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
      <div className="border-b border-slate-100 px-6 py-4">
        <h2 className="text-base font-bold text-slate-900">
          Recent Student Registrations
        </h2>
        <p className="text-xs text-slate-500">
          Latest students signed up via the FaceSync mobile app
        </p>
      </div>

      {items.length === 0 ? (
        <div className="px-6 py-12 text-center text-sm text-slate-500">
          No students registered yet.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-6 py-3">Student</th>
                <th className="px-6 py-3">ID &amp; Department</th>
                <th className="px-6 py-3">Face Status</th>
                <th className="px-6 py-3">Joined</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {items.map(student => {
                const badge = faceBadge(student.faceRegistrationStatus);
                return (
                  <tr key={student.id} className="hover:bg-slate-50/60">
                    <td className="px-6 py-3.5">
                      <Link
                        href={`/students/${student.id}`}
                        className="group flex items-center gap-3"
                      >
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#edf4ff] text-xs font-bold text-[#1664e8]">
                          {getInitials(student.fullName)}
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
                    <td className="px-6 py-3.5">
                      <p className="font-mono text-xs font-semibold text-slate-800">
                        {student.studentCode}
                      </p>
                      <p className="text-xs text-slate-500">
                        {student.department ?? '—'}
                        {student.course ? ` • ${student.course}` : ''}
                      </p>
                    </td>
                    <td className="px-6 py-3.5">
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${badge.className}`}
                      >
                        {badge.label}
                      </span>
                    </td>
                    <td className="px-6 py-3.5 text-xs text-slate-500">
                      {formatDate(student.createdAt)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
