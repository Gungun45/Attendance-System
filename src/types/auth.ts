import type { StudentProfile } from './student';

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message: string;
}

export interface AuthSession {
  token: string;
  studentId: string;
  issuedAt: string;
  expiresAt: string;
  isMockSession: boolean;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  session: AuthSession;
  student: StudentProfile;
}

export interface RegistrationLocationSnapshot {
  latitude: number;
  longitude: number;
  accuracyMeters: number | null;
  capturedAt: string;
}

export interface RegistrationFaceScanSnapshot {
  scannedAt: string;
  faceCount: number;
  headCentered: boolean;
  eyesOpenCheckPassed: boolean | null;
  source: 'mlkit_on_device';
}

export interface RegisterRequest {
  fullName: string;
  studentId: string;
  email: string;
  phoneNumber: string;
  department: string;
  course: string;
  password: string;
  confirmPassword: string;
  location: RegistrationLocationSnapshot | null;
  faceScan: RegistrationFaceScanSnapshot | null;
}

export interface RegisterResponse {
  session: AuthSession;
  student: StudentProfile;
}

export interface ForgotPasswordRequest {
  email: string;
}

export interface ForgotPasswordResponse {
  email: string;
  requestedAt: string;
  message: string;
  isMockResponse: boolean;
}

export interface StoredPasswordResetRequest {
  email: string;
  requestedAt: string;
}

export type FieldErrors<T extends string = string> = Partial<Record<T, string>>;

export interface AuthRepository {
  login(payload: LoginRequest): Promise<LoginResponse>;
  register(payload: RegisterRequest): Promise<RegisterResponse>;
  requestPasswordReset(
    payload: ForgotPasswordRequest,
  ): Promise<ForgotPasswordResponse>;
  restoreSession(): Promise<LoginResponse | null>;
  logout(): Promise<void>;
}
