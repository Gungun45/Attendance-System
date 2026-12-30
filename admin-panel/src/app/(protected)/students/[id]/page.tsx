import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  ArrowLeft,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  Clock,
  Mail,
  MapPin,
  Phone,
  ScanFace,
} from 'lucide-react';
import { StudentDetailActions } from '@/components/students/StudentDetailActions';
import { requireAdminUser } from '@/lib/auth/requireAdmin';
import {
  getStudentFaceBadge,
  getStudentInitials,
} from '@/lib/students/types';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import type { FaceRegistrationStatus } from '@/lib/supabase/types';

export const dynamic = 'force-dynamic';

function formatDateTime(iso: string | null): string {
  if (!iso) {
    return '—';
  }
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) {
    return '—';
  }
  return d.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export default async function StudentDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdminUser();
  const { id } = await params;
  const supabase = await createSupabaseServerClient();

  const [
    studentRes,
    attendanceRes,
    faceHistoryRes,
    faceProfileRes,
    enrollmentsRes,
  ] = await Promise.all([
    supabase
      .from('students')
      .select(
        'id, student_id, full_name, email, phone, department, course, is_active, face_registration_status, registration_latitude, registration_longitude, registration_accuracy_meters, created_at, updated_at',
      )
      .eq('id', id)
      .maybeSingle(),
    supabase
      .from('attendance_records')
      .select(
        'id, class_id, attendance_date, check_in_time, location_id, distance_meters, face_verified, liveness_verified, is_late, status, classes(name, code), attendance_locations(name)',
      )
      .eq('student_id', id)
      .order('attendance_date', { ascending: false })
      .order('created_at', { ascending: false })
      .limit(100),
    supabase
      .from('face_analysis_history')
      .select('id, analysis_type, result_data, created_at')
      .eq('student_id', id)
      .order('created_at', { ascending: false })
      .limit(30),
    // Never select encrypted_embedding — metadata columns only.
    supabase
      .from('face_profiles')
      .select('id, model_version, is_active, created_at')
      .eq('student_id', id)
      .maybeSingle(),
    supabase
      .from('class_students')
      .select('class_id, classes(id, name, code, department)')
      .eq('student_id', id),
  ]);

  if (!studentRes.data) {
    notFound();
  }

  const student = studentRes.data;
  const faceStatus =
    (student.face_registration_status as FaceRegistrationStatus) ??
    'not_registered';
  const faceBadge = getStudentFaceBadge(faceStatus);
  const isActive = student.is_active !== false;
  const attendanceRows = attendanceRes.data ?? [];
  const faceLogs = faceHistoryRes.data ?? [];

  const presentCount = attendanceRows.filter(r => r.status === 'present').length;
  const lateCount = attendanceRows.filter(
    r => r.status === 'present' && r.is_late,
  ).length;
  const absentCount = attendanceRows.filter(r => r.status === 'absent').length;
  const attendanceRate =
    attendanceRows.length > 0
      ? Math.round((presentCount / attendanceRows.length) * 1000) / 10
      : 0;

  const enrolledClasses = (enrollmentsRes.data ?? [])
    .map(row => {
      const cls = Array.isArray(row.classes) ? row.classes[0] : row.classes;
      return cls as {
        id: string;
        name: string;
        code: string;
        department: string | null;
      } | null;
    })
    .filter(
      (
        c,
      ): c is {
        id: string;
        name: string;
        code: string;
        department: string | null;
      } => Boolean(c),
    );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/students"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-[#1664e8]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Students
        </Link>
      </div>

      {/* Profile Header Card */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex flex-wrap items-start justify-between gap-6">
          <div className="flex items-start gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#edf4ff] text-lg font-bold text-[#1664e8]">
              {getStudentInitials(student.full_name as string)}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-bold text-slate-900">
                  {student.full_name as string}
                </h1>
                <span
                  className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                    isActive
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                      : 'border-red-200 bg-red-50 text-red-700'
                  }`}
                >
                  {isActive ? 'Active' : 'Inactive'}
                </span>
                <span
                  className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${faceBadge.className}`}
                >
                  {faceBadge.label}
                </span>
              </div>
              <p className="mt-1 font-mono text-sm font-semibold text-[#1664e8]">
                {student.student_id as string}
              </p>
              <p className="mt-1 text-sm text-slate-600">
                {(student.department as string | null) ?? 'No department'}
                {student.course ? ` • ${student.course as string}` : ''}
              </p>
            </div>
          </div>

          <StudentDetailActions
            studentId={student.id as string}
            initialIsActive={isActive}
            initialFaceStatus={faceStatus}
          />
        </div>

        <div className="mt-6 grid gap-4 border-t border-slate-100 pt-5 sm:grid-cols-2 lg:grid-cols-4">
          <div className="flex items-center gap-2.5 text-sm text-slate-700">
            <Mail className="h-4 w-4 text-slate-400" />
            <span className="truncate">{student.email as string}</span>
          </div>
          <div className="flex items-center gap-2.5 text-sm text-slate-700">
            <Phone className="h-4 w-4 text-slate-400" />
            <span>{(student.phone as string | null) ?? 'Not provided'}</span>
          </div>
          <div className="flex items-center gap-2.5 text-sm text-slate-700">
            <MapPin className="h-4 w-4 text-slate-400" />
            <span>
              {student.registration_latitude !== null &&
              student.registration_longitude !== null
                ? `${Number(student.registration_latitude).toFixed(4)}, ${Number(student.registration_longitude).toFixed(4)}`
                : 'No signup GPS'}
            </span>
          </div>
          <div className="flex items-center gap-2.5 text-sm text-slate-700">
            <ScanFace className="h-4 w-4 text-slate-400" />
            <span>
              {faceProfileRes.data
                ? `Embedding v${faceProfileRes.data.model_version as string}`
                : 'No biometric vector'}
            </span>
          </div>
        </div>

        {/* Enrolled Classes */}
        <div className="mt-5 border-t border-slate-100 pt-4">
          <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500">
            <BookOpen className="h-3.5 w-3.5 text-[#1664e8]" />
            Enrolled Classes ({enrolledClasses.length})
          </p>
          {enrolledClasses.length === 0 ? (
            <p className="text-xs text-slate-500">
              Not enrolled in any class yet. Enroll this student from{' '}
              <Link href="/classes" className="font-semibold text-[#1664e8] hover:underline">
                Classes
              </Link>
              .
            </p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {enrolledClasses.map(cls => (
                <Link
                  key={cls.id}
                  href={`/classes/${cls.id}`}
                  className="inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-[#edf4ff] px-3 py-1 text-xs font-semibold text-[#1664e8] hover:bg-blue-100"
                >
                  <span className="font-mono">{cls.code}</span>
                  <span>{cls.name}</span>
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Attendance KPI Strip */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Attendance Rate
          </p>
          <p className="mt-2 text-2xl font-bold text-[#1664e8]">
            {attendanceRate}%
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Total Present
          </p>
          <p className="mt-2 text-2xl font-bold text-emerald-700">
            {presentCount}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Late Check-Ins
          </p>
          <p className="mt-2 text-2xl font-bold text-amber-600">{lateCount}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Absent
          </p>
          <p className="mt-2 text-2xl font-bold text-red-600">{absentCount}</p>
        </div>
      </section>

      <div className="grid gap-6 xl:grid-cols-12">
        {/* Attendance History */}
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs xl:col-span-8">
          <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
            <div className="flex items-center gap-2">
              <CalendarClock className="h-4 w-4 text-[#1664e8]" />
              <h2 className="text-base font-bold text-slate-900">
                Attendance Records ({attendanceRows.length})
              </h2>
            </div>
            <span className="text-xs font-semibold text-emerald-700">
              {presentCount} Present
            </span>
          </div>

          {attendanceRows.length === 0 ? (
            <div className="px-6 py-10 text-center text-sm text-slate-500">
              No attendance records yet for this student.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-5 py-3">Date</th>
                    <th className="px-5 py-3">Class</th>
                    <th className="px-5 py-3">Check-In</th>
                    <th className="px-5 py-3">Checks</th>
                    <th className="px-5 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {attendanceRows.map(row => {
                    const cls = Array.isArray(row.classes)
                      ? row.classes[0]
                      : row.classes;
                    const loc = Array.isArray(row.attendance_locations)
                      ? row.attendance_locations[0]
                      : row.attendance_locations;
                    return (
                      <tr key={row.id as string}>
                        <td className="px-5 py-3 font-mono text-xs font-semibold text-slate-800">
                          {row.attendance_date as string}
                        </td>
                        <td className="px-5 py-3 text-xs">
                          {row.class_id && cls ? (
                            <Link
                              href={`/classes/${row.class_id as string}`}
                              className="font-semibold text-[#1664e8] hover:underline"
                            >
                              {(cls as { code: string }).code} —{' '}
                              {(cls as { name: string }).name}
                            </Link>
                          ) : (
                            <span className="text-slate-400">General</span>
                          )}
                        </td>
                        <td className="px-5 py-3 text-xs text-slate-600">
                          {formatDateTime(row.check_in_time as string | null)}
                        </td>
                        <td className="px-5 py-3 text-xs text-slate-600">
                          {row.location_id
                            ? `${(loc as { name?: string } | null)?.name ?? 'GPS'} ${row.distance_meters !== null ? `(${row.distance_meters}m)` : ''}`
                            : 'No GPS'}{' '}
                          • {row.face_verified ? 'Face OK' : '—'}
                        </td>
                        <td className="px-5 py-3">
                          <span
                            className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-semibold ${
                              row.status === 'present'
                                ? row.is_late
                                  ? 'border-amber-200 bg-amber-50 text-amber-700'
                                  : 'border-emerald-200 bg-emerald-50 text-emerald-700'
                                : 'border-red-200 bg-red-50 text-red-700'
                            }`}
                          >
                            {row.status === 'present' ? (
                              <CheckCircle2 className="h-3 w-3" />
                            ) : (
                              <Clock className="h-3 w-3" />
                            )}
                            {row.status === 'present'
                              ? row.is_late
                                ? 'Late'
                                : 'Present'
                              : 'Absent'}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Face Analysis History */}
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs xl:col-span-4">
          <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
            <div className="flex items-center gap-2">
              <ScanFace className="h-4 w-4 text-[#1664e8]" />
              <h2 className="text-base font-bold text-slate-900">
                Face Logs ({faceLogs.length})
              </h2>
            </div>
            <span className="text-xs text-slate-500">Metadata only</span>
          </div>

          {faceLogs.length === 0 ? (
            <div className="px-6 py-10 text-center text-sm text-slate-500">
              No face scan logs recorded yet for this student.
            </div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {faceLogs.map(log => {
                const result = (log.result_data ?? {}) as Record<string, unknown>;
                const summary =
                  typeof result.summary === 'string'
                    ? result.summary
                    : (log.analysis_type as string);
                const isFailure =
                  String(log.analysis_type).toLowerCase().includes('fail') ||
                  result.verified === false;
                return (
                  <li key={log.id as string} className="px-6 py-3.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-semibold text-slate-900">
                          {summary}
                        </p>
                        <p className="font-mono text-[11px] text-slate-500">
                          {log.analysis_type as string}
                        </p>
                      </div>
                      <span
                        className={`shrink-0 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${
                          isFailure
                            ? 'border-red-200 bg-red-50 text-red-700'
                            : 'border-blue-200 bg-[#edf4ff] text-[#1664e8]'
                        }`}
                      >
                        {isFailure ? 'Failed' : 'Logged'}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-400">
                      {formatDateTime(log.created_at as string)}
                    </p>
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
