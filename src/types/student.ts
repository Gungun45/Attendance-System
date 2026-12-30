export type FaceRegistrationStatus =
  | 'not_registered'
  | 'pending_verification'
  | 'registered';

export interface StudentProfile {
  id: string;
  fullName: string;
  studentId: string;
  email: string;
  phoneNumber: string;
  department: string;
  course: string;
  profileImageUrl: string | null;
  faceRegistrationStatus: FaceRegistrationStatus;
  createdAt: string;
  updatedAt: string;
}

export interface UpdateProfileRequest {
  studentId: string;
  fullName: string;
  phoneNumber: string;
  department: string;
  course: string;
}

export interface AppSettings {
  notificationsEnabled: boolean;
  locationAccessEnabled: boolean;
  themeMode: 'light';
}

export interface UpcomingClassItem {
  id: string;
  subject: string;
  timeRange: string;
  roomLabel: string;
  isMockItem: boolean;
}

/**
 * Non-sensitive metadata describing face registration status.
 * Raw facial images and biometric embeddings are intentionally excluded.
 */
export interface FaceRegistrationMetadata {
  studentId: string;
  status: FaceRegistrationStatus;
  registeredAt: string | null;
  lastUpdatedAt: string;
  isMockState: boolean;
}
