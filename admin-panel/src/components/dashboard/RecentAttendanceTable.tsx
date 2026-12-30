import Link from 'next/link';
import { CheckCircle2, Clock, MapPin, ScanFace } from 'lucide-react';
import type { RecentAttendanceItem } from '@/lib/dashboard/getDashboardData';

export interface RecentAttendanceTableProps {
  items: RecentAttendanceItem[];
}

function formatTime(iso: string | null): string {
  if (!iso) {
    return '—';
  }
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return '—';
  }
  return date.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function RecentAttendanceTable({ items }: RecentAttendanceTableProps) {
  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
      <div className="border-b border-slate-100 px-6 py-4">
        <h2 className="text-base font-bold text-slate-900">
          Recent Attendance
        </h2>
        <p className="text-xs text-slate-500">
          Latest check-ins recorded in Supabase
        </p>
      </div>

      {items.length === 0 ? (
        <div className="px-6 py-12 text-center text-sm text-slate-500">
          No attendance records recorded yet.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-6 py-3">Student</th>
                <th className="px-6 py-3">Date &amp; Time</th>
                <th className="px-6 py-3">Checks</th>
                <th className="px-6 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {items.map(item => (
                <tr key={item.id} className="hover:bg-slate-50/60">
                  <td className="px-6 py-3.5">
                    <Link
                      href={`/students/${item.studentUuid}`}
                      className="font-semibold text-slate-900 hover:text-[#1664e8]"
                    >
                      {item.studentName}
                    </Link>
                    <p className="text-xs text-slate-500">
                      {item.studentCode}
                      {item.department ? ` • ${item.department}` : ''}
                    </p>
                  </td>
                  <td className="px-6 py-3.5">
                    <p className="text-sm font-medium text-slate-800">
                      {item.attendanceDate}
                    </p>
                    <p className="text-xs text-slate-500">
                      {formatTime(item.checkInTime)}
                    </p>
                  </td>
                  <td className="px-6 py-3.5">
                    <div className="flex flex-wrap gap-1.5">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${
                          item.faceVerified
                            ? 'border-blue-200 bg-[#edf4ff] text-[#1664e8]'
                            : 'border-slate-200 bg-slate-50 text-slate-500'
                        }`}
                      >
                        <ScanFace className="h-3 w-3" />
                        Face {item.faceVerified ? 'OK' : '—'}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${
                          item.locationVerified
                            ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                            : 'border-slate-200 bg-slate-50 text-slate-500'
                        }`}
                      >
                        <MapPin className="h-3 w-3" />
                        {item.locationVerified ? 'GPS OK' : 'Optional'}
                      </span>
                    </div>
                  </td>
                  <td className="px-6 py-3.5">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                        item.status === 'present'
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                          : 'border-amber-200 bg-amber-50 text-amber-700'
                      }`}
                    >
                      {item.status === 'present' ? (
                        <CheckCircle2 className="h-3.5 w-3.5" />
                      ) : (
                        <Clock className="h-3.5 w-3.5" />
                      )}
                      {item.status === 'present' ? 'Present' : 'Absent'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
