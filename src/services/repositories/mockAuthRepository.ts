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
} from '../../types';
import {
  AppError,
  createDemoId,
  createMockCredentialDigest,
  hasFieldErrors,
  normalizeEmail,
  normalizeStudentId,
  validateForgotPasswordForm,
  validateLoginForm,
  validateRegisterForm,
} from '../../utils';
import { appDataStorage } from '../storage/appDataStorage';

const SESSION_DURATION_MS = 7 * 24 * 60 * 60 * 1000;

function createLocalSession(studentId: string): AuthSession {
  const now = Date.now();
  return {
    token: createDemoId('local_tok'),
    studentId,
    issuedAt: new Date(now).toISOString(),
    expiresAt: new Date(now + SESSION_DURATION_MS).toISOString(),
    isMockSession: false,
  };
}

/**
 * Local MMKV-backed AuthRepository (no fake/pre-seeded results).
 * Will be swapped for SupabaseAuthRepository once the user shares table schema.
 */
export const mockAuthRepository: AuthRepository = {
  async login(payload: LoginRequest): Promise<LoginResponse> {
    const validationErrors = validateLoginForm(payload);
    if (hasFieldErrors(validationErrors)) {
      throw new AppError(
        'VALIDATION_ERROR',
        'Please fix the highlighted fields and try again.',
        { fieldErrors: validationErrors },
      );
    }

    const email = normalizeEmail(payload.email);
    const account = appDataStorage.findAccountByEmail(email);
    if (!account) {
      throw new AppError(
        'INVALID_CREDENTIALS',
        'No account found for this email on this device. Please register first or connect Supabase.',
      );
    }

    const expectedDigest = createMockCredentialDigest(email, payload.password);
    if (account.mockCredentialDigest !== expectedDigest) {
      throw new AppError(
        'INVALID_CREDENTIALS',
        'Incorrect password. Please check your password and try again.',
      );
    }

    const faceMeta = appDataStorage.getFaceRegistrationStatus(
      account.student.studentId,
    );
    const student: StudentProfile = {
      ...account.student,
      faceRegistrationStatus:
        faceMeta?.status ?? account.student.faceRegistrationStatus,
    };

    const session = createLocalSession(student.studentId);
    appDataStorage.saveSession(session);

    return { session, student };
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

    const email = normalizeEmail(payload.email);
    const studentId = normalizeStudentId(payload.studentId);

    if (appDataStorage.findAccountByEmail(email)) {
      throw new AppError(
        'DUPLICATE_EMAIL',
        'An account with this email already exists on this device.',
        { fieldErrors: { email: 'This email is already registered.' } },
      );
    }

    if (appDataStorage.findAccountByStudentId(studentId)) {
      throw new AppError(
        'DUPLICATE_STUDENT_ID',
        'This Student ID is already registered on this device.',
        { fieldErrors: { studentId: 'This Student ID is already registered.' } },
      );
    }

    const nowIso = new Date().toISOString();
    const initialFaceStatus = payload.faceScan
      ? 'pending_verification'
      : 'not_registered';

    const student: StudentProfile = {
      id: createDemoId('stu'),
      fullName: payload.fullName.trim(),
      studentId,
      email,
      phoneNumber: payload.phoneNumber.trim(),
      department: payload.department.trim(),
      course: payload.course.trim(),
      profileImageUrl: null,
      faceRegistrationStatus: initialFaceStatus,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    appDataStorage.addDemoAccount({
      student,
      mockCredentialDigest: createMockCredentialDigest(email, payload.password),
    });

    appDataStorage.saveFaceRegistrationStatus({
      studentId,
      status: initialFaceStatus,
      registeredAt: payload.faceScan ? payload.faceScan.scannedAt : null,
      lastUpdatedAt: nowIso,
      isMockState: false,
    });

    if (payload.faceScan) {
      const existing = appDataStorage.getFaceAnalysisHistory();
      appDataStorage.saveFaceAnalysisHistory([
        {
          id: createDemoId('fa'),
          studentId,
          analyzedAt: payload.faceScan.scannedAt,
          status: 'awaiting_sdk',
          summary: `On-device ML Kit face scan captured (${payload.faceScan.faceCount} face detected)`,
          lightingLabel:
            payload.faceScan.eyesOpenCheckPassed === true
              ? 'Good'
              : 'Unknown',
          framingLabel: payload.faceScan.headCentered ? 'Centered' : 'Adjusted',
          notes:
            'Real ML Kit face detection succeeded during registration. Biometric template storage awaits backend /api/face/register integration.',
          isMockRecord: false,
        },
        ...existing,
      ]);
    }

    const session = createLocalSession(studentId);
    appDataStorage.saveSession(session);

    return { session, student };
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

    throw new AppError(
      'API_NOT_CONFIGURED',
      'Password reset emails require Supabase Auth to be connected. Please configure your Supabase table/auth integration first.',
    );
  },

  async restoreSession(): Promise<LoginResponse | null> {
    const session = appDataStorage.getSession();
    if (!session) {
      return null;
    }

    const isExpired = new Date(session.expiresAt).getTime() <= Date.now();
    if (isExpired) {
      appDataStorage.clearSession();
      return null;
    }

    const account = appDataStorage.findAccountByStudentId(session.studentId);
    if (!account) {
      appDataStorage.clearSession();
      return null;
    }

    const faceMeta = appDataStorage.getFaceRegistrationStatus(
      account.student.studentId,
    );
    return {
      session,
      student: {
        ...account.student,
        faceRegistrationStatus:
          faceMeta?.status ?? account.student.faceRegistrationStatus,
      },
    };
  },

  async logout(): Promise<void> {
    appDataStorage.clearSession();
  },
};
