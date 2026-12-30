import type { FaceRegistrationStatus } from '@/lib/supabase/types';

export interface StudentListItem {
  id: string;
  studentCode: string;
  fullName: string;
  email: string;
  phone: string | null;
  department: string | null;
  course: string | null;
  isActive: boolean;
  faceRegistrationStatus: FaceRegistrationStatus;
  enrolledClassCount: number;
  presentCount: number;
  absentCount: number;
  createdAt: string;
  updatedAt: string;
}

export function getStudentFaceBadge(status: FaceRegistrationStatus): {
  label: string;
  className: string;
} {
  switch (status) {
    case 'registered':
      return {
        label: 'Verified',
        className: 'border-emerald-200 bg-emerald-50 text-emerald-700',
      };
    case 'pending_verification':
      return {
        label: 'Pending Review',
        className: 'border-blue-200 bg-[#edf4ff] text-[#1664e8]',
      };
    default:
      return {
        label: 'Not Registered',
        className: 'border-slate-200 bg-slate-50 text-slate-600',
      };
  }
}

export function getStudentInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) {
    return 'ST';
  }
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}
