import { StudentsManager } from '@/components/students/StudentsManager';
import { requireAdminUser } from '@/lib/auth/requireAdmin';
import type { StudentListItem } from '@/lib/students/types';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import type { FaceRegistrationStatus } from '@/lib/supabase/types';

export const dynamic = 'force-dynamic';

export default async function StudentsPage() {
  await requireAdminUser();
  const supabase = await createSupabaseServerClient();

  const [studentsRes, attendanceRes, enrollmentsRes] = await Promise.all([
    supabase
      .from('students')
      .select(
        'id, student_id, full_name, email, phone, department, course, is_active, face_registration_status, created_at, updated_at',
      )
      .order('created_at', { ascending: false }),
    supabase.from('attendance_records').select('student_id, status'),
    supabase.from('class_students').select('student_id'),
  ]);

  const attStats = new Map<string, { present: number; absent: number }>();
  for (const row of attendanceRes.data ?? []) {
    const sid = row.student_id as string;
    const cur = attStats.get(sid) ?? { present: 0, absent: 0 };
    if (row.status === 'present') {
      cur.present += 1;
    } else if (row.status === 'absent') {
      cur.absent += 1;
    }
    attStats.set(sid, cur);
  }

  const classCounts = new Map<string, number>();
  for (const row of enrollmentsRes.data ?? []) {
    const sid = row.student_id as string;
    classCounts.set(sid, (classCounts.get(sid) ?? 0) + 1);
  }

  const initialStudents: StudentListItem[] = (studentsRes.data ?? []).map(
    row => {
      const id = row.id as string;
      const stats = attStats.get(id) ?? { present: 0, absent: 0 };
      return {
        id,
        studentCode: row.student_id as string,
        fullName: row.full_name as string,
        email: row.email as string,
        phone: (row.phone as string | null) ?? null,
        department: (row.department as string | null) ?? null,
        course: (row.course as string | null) ?? null,
        isActive: row.is_active !== false,
        faceRegistrationStatus:
          (row.face_registration_status as FaceRegistrationStatus) ??
          'not_registered',
        enrolledClassCount: classCounts.get(id) ?? 0,
        presentCount: stats.present,
        absentCount: stats.absent,
        createdAt: row.created_at as string,
        updatedAt: row.updated_at as string,
      };
    },
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">
          Student Management
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Click any student to view their complete attendance history, enrolled
          classes, and face scan logs.
        </p>
      </div>

      {studentsRes.error ? (
        <div
          role="alert"
          className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          Could not load students: {studentsRes.error.message}
        </div>
      ) : null}

      <StudentsManager initialStudents={initialStudents} />
    </div>
  );
}
