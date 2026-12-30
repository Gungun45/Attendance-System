import type {
  AttendanceRepository,
  AuthRepository,
  FaceRepository,
} from '../../types';
import { supabaseAttendanceRepository } from '../supabase/supabaseAttendanceRepository';
import { supabaseAuthRepository } from '../supabase/supabaseAuthRepository';
import { supabaseFaceRepository } from '../supabase/supabaseFaceRepository';

/**
 * Connected directly to live Supabase project repositories.
 */
export const authRepository: AuthRepository = supabaseAuthRepository;
export const faceRepository: FaceRepository = supabaseFaceRepository;
export const attendanceRepository: AttendanceRepository =
  supabaseAttendanceRepository;
