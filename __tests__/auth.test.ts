import { appDataStorage, mmkvStorage } from '../src/services';
import { mockAuthRepository } from '../src/services/repositories/mockAuthRepository';
import {
  hasFieldErrors,
  validateForgotPasswordForm,
  validateLoginForm,
  validateRegisterForm,
} from '../src/utils';

const SAMPLE_LOCATION = {
  latitude: 28.6139,
  longitude: 77.209,
  accuracyMeters: 12,
  capturedAt: '2026-12-28T06:00:00.000Z',
};

describe('validation helpers', () => {
  it('validates login form inputs', () => {
    expect(hasFieldErrors(validateLoginForm({ email: '', password: '' }))).toBe(
      true,
    );
    expect(
      hasFieldErrors(
        validateLoginForm({
          email: 'student@university.edu',
          password: 'Password1',
        }),
      ),
    ).toBe(false);
  });

  it('validates registration form rules and password match', () => {
    const errors = validateRegisterForm({
      fullName: 'A',
      studentId: '12',
      email: 'not-an-email',
      phoneNumber: '123',
      department: '',
      course: '',
      password: 'weak',
      confirmPassword: 'different',
      location: null,
      faceScan: null,
    });

    expect(errors.fullName).toBeDefined();
    expect(errors.studentId).toBeDefined();
    expect(errors.email).toBeDefined();
    expect(errors.phoneNumber).toBeDefined();
    expect(errors.department).toBeDefined();
    expect(errors.course).toBeDefined();
    expect(errors.password).toBeDefined();
    expect(errors.confirmPassword).toBeDefined();
  });

  it('validates forgot password email', () => {
    expect(validateForgotPasswordForm({ email: 'bad' }).email).toBeDefined();
    expect(
      validateForgotPasswordForm({ email: 'student@university.edu' }).email,
    ).toBeUndefined();
  });
});

describe('authRepository (no mock results)', () => {
  beforeEach(() => {
    mmkvStorage.clearAll();
  });

  it('allows registration without location access (optional)', async () => {
    const registered = await mockAuthRepository.register({
      fullName: 'Riya Sharma',
      studentId: 'STU-2026-2050',
      email: 'riya.sharma@university.edu',
      phoneNumber: '+1 555 019 1122',
      department: 'Computer Science',
      course: 'B.Tech Computer Science',
      password: 'Password1',
      confirmPassword: 'Password1',
      location: null,
      faceScan: null,
    });
    expect(registered.student.studentId).toBe('STU-2026-2050');
    expect(registered.student.faceRegistrationStatus).toBe('not_registered');
  });

  it('registers with location + optional face scan, logs in, restores, and rejects duplicates', async () => {
    const payload = {
      fullName: 'Maya Nair',
      studentId: 'STU-2026-2099',
      email: 'maya.nair@university.edu',
      phoneNumber: '+1 555 019 3344',
      department: 'Data Science & AI',
      course: 'B.Tech Data Science',
      password: 'Password1',
      confirmPassword: 'Password1',
      location: SAMPLE_LOCATION,
      faceScan: {
        scannedAt: '2026-12-28T06:00:00.000Z',
        faceCount: 1,
        headCentered: true,
        eyesOpenCheckPassed: true,
        source: 'mlkit_on_device' as const,
      },
    };

    const registered = await mockAuthRepository.register(payload);
    expect(registered.student.studentId).toBe('STU-2026-2099');
    expect(registered.student.faceRegistrationStatus).toBe(
      'pending_verification',
    );
    expect(appDataStorage.getFaceAnalysisHistory('STU-2026-2099')).toHaveLength(
      1,
    );

    const restored = await mockAuthRepository.restoreSession();
    expect(restored?.student.studentId).toBe('STU-2026-2099');

    await mockAuthRepository.logout();
    expect(await mockAuthRepository.restoreSession()).toBeNull();

    const loginResult = await mockAuthRepository.login({
      email: payload.email,
      password: payload.password,
    });
    expect(loginResult.student.email).toBe(payload.email);

    await expect(
      mockAuthRepository.register({
        ...payload,
        studentId: 'STU-2026-3000',
      }),
    ).rejects.toThrow(/email already exists/i);
  });

  it('errors explicitly on password reset until Supabase Auth is wired', async () => {
    await expect(
      mockAuthRepository.requestPasswordReset({
        email: 'maya.nair@university.edu',
      }),
    ).rejects.toThrow(/supabase/i);
  });
});
