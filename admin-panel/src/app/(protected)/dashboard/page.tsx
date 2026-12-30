import Link from 'next/link';
import {
  Activity,
  AlertCircle,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  MapPin,
  ScanFace,
  UserCheck,
  UserX,
  Users,
} from 'lucide-react';
import { AttendanceTrendChart } from '@/components/dashboard/AttendanceTrendChart';
import { RecentAttendanceTable } from '@/components/dashboard/RecentAttendanceTable';
import { RecentStudentsTable } from '@/components/dashboard/RecentStudentsTable';
import { RefreshButton } from '@/components/dashboard/RefreshButton';
import { StatCard } from '@/components/dashboard/StatCard';
import { requireAdminUser } from '@/lib/auth/requireAdmin';
import { getDashboardData } from '@/lib/dashboard/getDashboardData';

export const dynamic = 'force-dynamic';

export default async function AdminDashboardPage() {
  const admin = await requireAdminUser();
  const data = await getDashboardData();

  const updatedTime = new Date(data.generatedAt).toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  });

  return (
    <div className="space-y-6">
      {/* Heading Row */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Dashboard Overview
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Welcome back, {admin.fullName} • Live data for{' '}
            <span className="font-semibold text-slate-700">
              {data.todayDateKey}
            </span>{' '}
            (updated {updatedTime})
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <RefreshButton />
          <Link
            href="/system"
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#edf4ff] px-3.5 py-2 text-xs font-semibold text-[#1664e8] transition hover:bg-blue-100"
          >
            <Activity className="h-3.5 w-3.5" />
            System Status
          </Link>
        </div>
      </div>

      {data.error ? (
        <div className="flex items-start gap-2.5 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>Failed to load some dashboard data: {data.error}</span>
        </div>
      ) : null}

      {/* Primary KPI Row */}
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total Students"
          value={data.totalStudents}
          subtitle="Registered in Supabase students"
          icon={Users}
          tone="blue"
        />
        <StatCard
          label="Present Today"
          value={data.presentToday}
          subtitle={`Checked in on ${data.todayDateKey}`}
          icon={UserCheck}
          tone="green"
        />
        <StatCard
          label="Absent Today"
          value={data.absentToday}
          subtitle="Not yet marked present today"
          icon={UserX}
          tone="amber"
        />
        <StatCard
          label="Attendance Rate"
          value={`${data.attendancePercentage}%`}
          subtitle="Present today ÷ total students"
          icon={CheckCircle2}
          tone="blue"
        />
      </section>

      {/* Secondary Operational Metrics */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Link
          href="/classes"
          className="flex items-center gap-3.5 rounded-2xl border border-slate-200 bg-white px-5 py-4 shadow-xs transition hover:border-blue-200 hover:bg-[#edf4ff]/50"
        >
          <div
            className={`flex h-10 w-10 items-center justify-center rounded-xl ${
              data.liveOpenSessions > 0
                ? 'bg-emerald-50 text-emerald-700'
                : 'bg-[#edf4ff] text-[#1664e8]'
            }`}
          >
            <BookOpen className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-500">
              Classes &amp; Live Windows
            </p>
            <p className="text-lg font-bold text-slate-900">
              {data.totalClasses}{' '}
              <span
                className={`text-xs font-semibold ${
                  data.liveOpenSessions > 0
                    ? 'text-emerald-700'
                    : 'text-[#1664e8]'
                }`}
              >
                {data.liveOpenSessions > 0
                  ? `(${data.liveOpenSessions} open) →`
                  : 'Manage →'}
              </span>
            </p>
          </div>
        </Link>

        <Link
          href="/geofencing"
          className="flex items-center gap-3.5 rounded-2xl border border-slate-200 bg-white px-5 py-4 shadow-xs transition hover:border-blue-200 hover:bg-[#edf4ff]/50"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#edf4ff] text-[#1664e8]">
            <MapPin className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-500">
              Active Geofences
            </p>
            <p className="text-lg font-bold text-slate-900">
              {data.activeGeofences}{' '}
              <span className="text-xs font-semibold text-[#1664e8]">
                Manage →
              </span>
            </p>
          </div>
        </Link>

        <Link
          href="/schedules"
          className="flex items-center gap-3.5 rounded-2xl border border-slate-200 bg-white px-5 py-4 shadow-xs transition hover:border-blue-200 hover:bg-[#edf4ff]/50"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#edf4ff] text-[#1664e8]">
            <CalendarClock className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-500">
              Active Schedules
            </p>
            <p className="text-lg font-bold text-slate-900">
              {data.activeSchedules}{' '}
              <span className="text-xs font-semibold text-[#1664e8]">
                Manage →
              </span>
            </p>
          </div>
        </Link>

        <Link
          href="/faces"
          className="flex items-center gap-3.5 rounded-2xl border border-slate-200 bg-white px-5 py-4 shadow-xs transition hover:border-blue-200 hover:bg-[#edf4ff]/50"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#edf4ff] text-[#1664e8]">
            <ScanFace className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-500">
              Face Scan Logs
            </p>
            <p className="text-lg font-bold text-slate-900">
              {data.totalFaceScans}{' '}
              <span className="text-xs font-semibold text-[#1664e8]">
                ({data.pendingFaceApprovals} pending) →
              </span>
            </p>
          </div>
        </Link>
      </section>

      {/* 7-Day Real Attendance Trend */}
      <AttendanceTrendChart
        buckets={data.weeklyTrend}
        totalStudents={data.totalStudents}
      />

      {/* Live Tables */}
      <div className="grid gap-6 xl:grid-cols-2">
        <RecentAttendanceTable items={data.recentAttendance} />
        <RecentStudentsTable items={data.recentStudents} />
      </div>
    </div>
  );
}
