import type { FaceRegistrationStatus } from '@/lib/supabase/types';

export interface FaceRegistryItem {
  studentId: string;
  studentCode: string;
  fullName: string;
  department: string | null;
  faceStatus: FaceRegistrationStatus;
  hasBiometricProfile: boolean;
  modelVersion: string | null;
  registrationDate: string | null;
  totalScans: number;
  failureCount: number;
  lastScanAt: string | null;
}
