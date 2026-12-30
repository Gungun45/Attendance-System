'use server';

import { revalidatePath } from 'next/cache';
import { requireAdminUser } from '@/lib/auth/requireAdmin';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import type { FaceRegistrationStatus } from '@/lib/supabase/types';

export interface ActionResult {
  ok: boolean;
  error?: string;
}

export async function toggleStudentActiveAction(
  studentId: string,
  isActive: boolean,
): Promise<ActionResult> {
  await requireAdminUser();

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from('students')
    .update({ is_active: isActive })
    .eq('id', studentId);

  if (error) {
    return { ok: false, error: error.message };
  }

  revalidatePath('/students');
  revalidatePath(`/students/${studentId}`);
  revalidatePath('/dashboard');
  return { ok: true };
}

export async function updateStudentFaceStatusAction(
  studentId: string,
  status: FaceRegistrationStatus,
): Promise<ActionResult> {
  await requireAdminUser();

  if (
    status !== 'not_registered' &&
    status !== 'pending_verification' &&
    status !== 'registered'
  ) {
    return { ok: false, error: 'Invalid face registration status.' };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from('students')
    .update({ face_registration_status: status })
    .eq('id', studentId);

  if (error) {
    return { ok: false, error: error.message };
  }

  revalidatePath('/students');
  revalidatePath(`/students/${studentId}`);
  revalidatePath('/faces');
  revalidatePath('/dashboard');
  return { ok: true };
}
