export type AdminRole = 'super_admin' | 'admin';

export interface AdminProfile {
  userId: string;
  email: string;
  fullName: string;
  role: AdminRole;
  isActive: boolean;
}
