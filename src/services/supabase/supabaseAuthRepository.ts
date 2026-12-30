import type {
  AuthRepository,
  AuthSession,
  ForgotPasswordRequest,
  ForgotPasswordResponse,
  LoginRequest,
  LoginResponse,
  RegisterRequest,
  RegisterResponse,
  StudentProfile,
  UpdateProfileRequest,
} from '../../types';
import {
  AppError,
  hasFieldErrors,
  normalizeEmail,
  normalizeStudentId,
  validateForgotPasswordForm,
  validateLoginForm,
  validateRegisterForm,
} from '../../utils';
import { getSupabaseClient } from './supabaseClient';

export interface StudentRow {
  id: string;
  student_id: string;
  full_name: string;
  email: string;
  phone: string | null;
  department: string | null;
  course: string | null;
  face_registration_status:
    | 'not_registered'
    | 'pending_verification'
    | 'registered';
  registration_latitude: number | null;
  registration_longitude: number | null;
  registration_accuracy_meters: number | null;
  created_at: string;
  updated_at: string;
}

export function mapStudentRow(row: StudentRow): StudentProfile {
  return {
    id: row.id,
    studentId: row.student_id,
    fullName: row.full_name,
    email: row.email,
    phoneNumber: row.phone ?? '',
    department: row.department ?? '',
    course: row.course ?? '',
    profileImageUrl: null,
    faceRegistrationStatus: row.face_registration_status ?? 'not_registered',
    createdAt: row.created_at,
    updatedAt: row.updated_at ?? row.created_at,
  };
}

function mapSupabaseSession(
  accessToken: string,
  expiresAtSeconds: number | undefined,
  studentId: string,
): AuthSession {
  const issuedAt = new Date().toISOString();
  const expiresAt = expiresAtSeconds
    ? new Date(expiresAtSeconds * 1000).toISOString()
    : new Date(Date.now() + 60 * 60 * 1000).toISOString();

  return {
    token: accessToken,
    studentId,
    issuedAt,
    expiresAt,
    isMockSession: false,
  };
}

async function fetchStudentProfileByUserId(
  userId: string,
): Promise<StudentProfile> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('students')
    .select(
      'id, student_id, full_name, email, phone, department, course, face_registration_status, registration_latitude, registration_longitude, registration_accuracy_meters, created_at, updated_at',
    )
    .eq('id', userId)
    .single();

  if (error || !data) {
    throw new AppError(
      'NETWORK_ERROR',
      error?.message ||
        'Could not fetch your student profile from Supabase students table.',
    );
  }

  return mapStudentRow(data as StudentRow);
}

export const supabaseAuthRepository: AuthRepository = {
  async login(payload: LoginRequest): Promise<LoginResponse> {
    const validationErrors = validateLoginForm(payload);
    if (hasFieldErrors(validationErrors)) {
      throw new AppError(
        'VALIDATION_ERROR',
        'Please fix the highlighted fields and try again.',
        { fieldErrors: validationErrors },
      );
    }

    const supabase = getSupabaseClient();
    const { data, error } = await supabase.auth.signInWithPassword({
      email: normalizeEmail(payload.email),
      password: payload.password,
    });

    if (error || !data.user || !data.session) {
      throw new AppError(
        'INVALID_CREDENTIALS',
        error?.message || 'Unable to sign in with Supabase.',
      );
    }

    const student = await fetchStudentProfileByUserId(data.user.id);
    return {
      session: mapSupabaseSession(
        data.session.access_token,
        data.session.expires_at,
        student.studentId,
      ),
      student,
    };
  },

  async register(payload: RegisterRequest): Promise<RegisterResponse> {
    const validationErrors = validateRegisterForm(payload);
    if (hasFieldErrors(validationErrors)) {
      throw new AppError(
        'VALIDATION_ERROR',
        'Please review the highlighted registration fields.',
        { fieldErrors: validationErrors },
      );
    }

    const supabase = getSupabaseClient();
    const email = normalizeEmail(payload.email);
    const studentId = normalizeStudentId(payload.studentId);
    const faceRegistrationStatus = payload.faceScan
      ? 'pending_verification'
      : 'not_registered';

    const { data, error } = await supabase.auth.signUp({
      email,
      password: payload.password,
      options: {
        data: {
          student_id: studentId,
          full_name: payload.fullName.trim(),
          phone: payload.phoneNumber.trim(),
          department: payload.department.trim(),
          course: payload.course.trim(),
          face_registration_status: faceRegistrationStatus,
          registration_latitude: payload.location?.latitude ?? null,
          registration_longitude: payload.location?.longitude ?? null,
          registration_accuracy_meters: payload.location?.accuracyMeters ?? null,
          face_scan: payload.faceScan
            ? {
                scanned_at: payload.faceScan.scannedAt,
                face_count: payload.faceScan.faceCount,
                head_centered: payload.faceScan.headCentered,
                eyes_open_check_passed: payload.faceScan.eyesOpenCheckPassed,
                source: payload.faceScan.source,
              }
            : null,
        },
      },
    });

    if (error || !data.user) {
      const msg = error?.message || 'Supabase registration failed.';
      const lower = msg.toLowerCase();
      if (lower.includes('database error saving new user')) {
        throw new AppError(
          'DUPLICATE_STUDENT_ID',
          'Could not save student profile in Supabase. That Student ID may already be registered, or check Supabase Auth logs.',
        );
      }
      throw new AppError(
        lower.includes('already') ? 'DUPLICATE_EMAIL' : 'UNKNOWN_ERROR',
        msg,
      );
    }

    // When email confirmation is enabled (mailer_autoconfirm = false),
    // the private.handle_new_student_user trigger already inserted the row
    // into public.students, but Supabase does not issue a JWT session yet.
    if (!data.session) {
      throw new AppError(
        'EMAIL_CONFIRMATION_REQUIRED',
        'Account saved in Supabase! Please check your email inbox to confirm your account, then sign in.',
      );
    }

    const student = await fetchStudentProfileByUserId(data.user.id);
    return {
      session: mapSupabaseSession(
        data.session.access_token,
        data.session.expires_at,
        student.studentId,
      ),
      student,
    };
  },

  async requestPasswordReset(
    payload: ForgotPasswordRequest,
  ): Promise<ForgotPasswordResponse> {
    const validationErrors = validateForgotPasswordForm(payload);
    if (hasFieldErrors(validationErrors)) {
      throw new AppError(
        'VALIDATION_ERROR',
        'Enter a valid email address to continue.',
        { fieldErrors: validationErrors },
      );
    }

    const supabase = getSupabaseClient();
    const email = normalizeEmail(payload.email);
    const { error } = await supabase.auth.resetPasswordForEmail(email);

    if (error) {
      throw new AppError('UNKNOWN_ERROR', error.message);
    }

    return {
      email,
      requestedAt: new Date().toISOString(),
      message:
        'Password reset request submitted to Supabase Auth. Check your email inbox.',
      isMockResponse: false,
    };
  },

  async restoreSession(): Promise<LoginResponse | null> {
    const supabase = getSupabaseClient();
    const {
      data: { session },
      error,
    } = await supabase.auth.getSession();

    if (error || !session) {
      return null;
    }

    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();

    if (userError || !user) {
      await supabase.auth.signOut();
      return null;
    }

    const student = await fetchStudentProfileByUserId(user.id);
    return {
      session: mapSupabaseSession(
        session.access_token,
        session.expires_at,
        student.studentId,
      ),
      student,
    };
  },

  async logout(): Promise<void> {
    const supabase = getSupabaseClient();
    const { error } = await supabase.auth.signOut();
    if (error) {
      throw new AppError('UNKNOWN_ERROR', error.message);
    }
  },
};

export async function updateSupabaseStudentProfile(
  userId: string,
  payload: UpdateProfileRequest,
): Promise<StudentProfile> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('students')
    .update({
      full_name: payload.fullName.trim(),
      phone: payload.phoneNumber.trim(),
      department: payload.department.trim(),
      course: payload.course.trim(),
      updated_at: new Date().toISOString(),
    })
    .eq('id', userId)
    .select(
      'id, student_id, full_name, email, phone, department, course, face_registration_status, registration_latitude, registration_longitude, registration_accuracy_meters, created_at, updated_at',
    )
    .single();

  if (error || !data) {
    throw new AppError(
      'NETWORK_ERROR',
      error?.message || 'Could not update your profile in Supabase.',
    );
  }

  return mapStudentRow(data as StudentRow);
}
