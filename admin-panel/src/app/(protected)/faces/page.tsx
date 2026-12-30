import { FacesManager } from '@/components/faces/FacesManager';
import { requireAdminUser } from '@/lib/auth/requireAdmin';
import type { FaceRegistryItem } from '@/lib/faces/types';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import type { FaceRegistrationStatus } from '@/lib/supabase/types';

export const dynamic = 'force-dynamic';

export default async function FacesPage() {
  await requireAdminUser();
  const supabase = await createSupabaseServerClient();

  const [studentsRes, profilesRes, historyRes] = await Promise.all([
    supabase
      .from('students')
      .select(
        'id, student_id, full_name, department, face_registration_status',
      )
      .order('full_name', { ascending: true }),
    // Column-level revoked encrypted_embedding; metadata ONLY.
    supabase
      .from('face_profiles')
      .select('student_id, model_version, is_active, created_at'),
    supabase
      .from('face_analysis_history')
      .select('student_id, analysis_type, result_data, created_at')
      .order('created_at', { ascending: false })
      .limit(1000),
  ]);

  const profileMap = new Map<
    string,
    { modelVersion: string; createdAt: string; isActive: boolean }
  >();
  for (const row of profilesRes.data ?? []) {
    profileMap.set(row.student_id as string, {
      modelVersion: row.model_version as string,
      createdAt: row.created_at as string,
      isActive: row.is_active !== false,
    });
  }

  const scanStats = new Map<
    string,
    {
      total: number;
      failures: number;
      earliestReg: string | null;
      latestScan: string | null;
    }
  >();

  for (const row of historyRes.data ?? []) {
    const sid = row.student_id as string;
    const type = String(row.analysis_type ?? '').toLowerCase();
    const result = (row.result_data ?? {}) as Record<string, unknown>;
    const createdAt = row.created_at as string;

    const current = scanStats.get(sid) ?? {
      total: 0,
      failures: 0,
      earliestReg: null,
      latestScan: null,
    };
    current.total += 1;
    if (
      type.includes('fail') ||
      result.verified === false ||
      result.outcome === 'failed' ||
      result.outcome === 'mismatch'
    ) {
      current.failures += 1;
    }
    if (type.includes('registration')) {
      if (!current.earliestReg || createdAt < current.earliestReg) {
        current.earliestReg = createdAt;
      }
    }
    if (!current.latestScan || createdAt > current.latestScan) {
      current.latestScan = createdAt;
    }
    scanStats.set(sid, current);
  }

  const initialItems: FaceRegistryItem[] = (studentsRes.data ?? []).map(s => {
    const id = s.id as string;
    const profile = profileMap.get(id);
    const stats = scanStats.get(id);
    return {
      studentId: id,
      studentCode: s.student_id as string,
      fullName: s.full_name as string,
      department: (s.department as string | null) ?? null,
      faceStatus:
        (s.face_registration_status as FaceRegistrationStatus) ??
        'not_registered',
      hasBiometricProfile: Boolean(profile?.isActive),
      modelVersion: profile?.modelVersion ?? null,
      registrationDate: profile?.createdAt ?? stats?.earliestReg ?? null,
      totalScans: stats?.total ?? 0,
      failureCount: stats?.failures ?? 0,
      lastScanAt: stats?.latestScan ?? null,
    };
  });

  const errorMessage =
    studentsRes.error?.message ||
    profilesRes.error?.message ||
    historyRes.error?.message ||
    null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">
          Face Registration Management
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Monitor student face registration statuses, verification failures, and
          registration dates without exposing biometric templates.
        </p>
      </div>

      {errorMessage ? (
        <div
          role="alert"
          className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          Could not load face registration data: {errorMessage}
        </div>
      ) : null}

      <FacesManager initialItems={initialItems} />
    </div>
  );
}
