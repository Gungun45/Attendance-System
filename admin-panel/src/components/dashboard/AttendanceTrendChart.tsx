import type { DailyAttendanceBucket } from '@/lib/dashboard/getDashboardData';

export interface AttendanceTrendChartProps {
  buckets: DailyAttendanceBucket[];
  totalStudents: number;
}

export function AttendanceTrendChart({
  buckets,
  totalStudents,
}: AttendanceTrendChartProps) {
  const maxValue = Math.max(
    1,
    totalStudents,
    ...buckets.map(b => Math.max(b.presentCount, b.absentCount)),
  );

  const hasAnyRecord = buckets.some(
    b => b.presentCount > 0 || b.absentCount > 0,
  );

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-bold text-slate-900">
            Last 7 Days Attendance
          </h2>
          <p className="text-xs text-slate-500">
            Daily recorded check-ins from Supabase{' '}
            <code className="font-mono text-slate-700">attendance_records</code>
          </p>
        </div>
        <div className="flex items-center gap-4 text-xs text-slate-600">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#1664e8]" />
            Present
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
            Absent
          </span>
        </div>
      </div>

      {!hasAnyRecord ? (
        <div className="mt-6 flex h-36 items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-4 text-center text-xs text-slate-500">
          No attendance records logged in the last 7 days yet.
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-7 gap-3">
          {buckets.map(bucket => {
            const presentHeight = Math.round(
              (bucket.presentCount / maxValue) * 100,
            );
            const absentHeight = Math.round(
              (bucket.absentCount / maxValue) * 100,
            );

            return (
              <div key={bucket.dateKey} className="flex flex-col items-center">
                <span className="mb-1.5 text-[11px] font-semibold text-slate-700">
                  {bucket.presentCount}
                </span>
                <div className="flex h-32 w-full max-w-12 items-end justify-center gap-1 rounded-lg bg-slate-50 p-1.5">
                  <div
                    className="w-3 rounded-t-sm bg-[#1664e8] transition-all"
                    style={{
                      height: `${bucket.presentCount > 0 ? Math.max(10, presentHeight) : 0}%`,
                    }}
                    title={`${bucket.dateKey}: ${bucket.presentCount} present`}
                  />
                  {bucket.absentCount > 0 ? (
                    <div
                      className="w-3 rounded-t-sm bg-slate-300 transition-all"
                      style={{ height: `${Math.max(10, absentHeight)}%` }}
                      title={`${bucket.dateKey}: ${bucket.absentCount} absent`}
                    />
                  ) : null}
                </div>
                <span className="mt-2 text-xs font-medium text-slate-600">
                  {bucket.label}
                </span>
                <span className="text-[10px] text-slate-400">
                  {bucket.dateKey.slice(5)}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
