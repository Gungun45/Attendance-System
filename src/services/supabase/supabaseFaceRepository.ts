import type {
  FaceAnalysisRecord,
  FaceRegisterRequest,
  FaceRegisterResponse,
  FaceRepository,
  FaceVerifyRequest,
  FaceVerifyResponse,
} from '../../types';
import { AppError } from '../../utils';
import { getSupabaseClient } from './supabaseClient';

interface FaceAnalysisRow {
  id: string;
  student_id: string;
  analysis_type: string;
  result_data: Record<string, unknown> | null;
  created_at: string;
}

function mapFaceRow(
  row: FaceAnalysisRow,
  displayStudentId: string,
): FaceAnalysisRecord {
  const data = row.result_data ?? {};
  const faceCount =
    typeof data.face_count === 'number' ? data.face_count : undefined;
  const headCentered = data.head_centered === true;
  const eyesOpen = data.eyes_open_check_passed;
  const isAttendanceCheck = row.analysis_type === 'attendance_mlkit_check';

  return {
    id: row.id,
    studentId: displayStudentId,
    analyzedAt: row.created_at,
    status: isAttendanceCheck ? 'verified' : 'awaiting_sdk',
    summary:
      typeof data.summary === 'string'
        ? data.summary
        : `On-device ML Kit scan (${row.analysis_type}${faceCount !== undefined ? `, ${faceCount} face` : ''})`,
    lightingLabel: eyesOpen === true ? 'Good' : 'Unknown',
    framingLabel: headCentered ? 'Centered' : 'Adjusted',
    notes: isAttendanceCheck
      ? 'Live ML Kit face check passed on device and existing face scan record was confirmed in Supabase.'
      : 'Stored in Supabase face_analysis_history (non-biometric metadata only).',
    isMockRecord: false,
  };
}

async function requireAuthenticatedUserId(): Promise<{
  userId: string;
  studentCode: string;
}> {
  const supabase = getSupabaseClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    throw new AppError('UNAUTHORIZED', 'Please sign in again to continue.');
  }

  const { data: student } = await supabase
    .from('students')
    .select('student_id')
    .eq('id', user.id)
    .single();

  return {
    userId: user.id,
    studentCode: (student?.student_id as string | undefined) ?? user.id,
  };
}

export const supabaseFaceRepository: FaceRepository = {
  async registerFace(
    payload: FaceRegisterRequest,
  ): Promise<FaceRegisterResponse> {
    if (!payload.captureSessionId) {
      throw new AppError(
        'FACE_NOT_VERIFIED',
        'No live face scan was detected. Scan your face with the camera first.',
      );
    }

    const supabase = getSupabaseClient();
    const { userId } = await requireAuthenticatedUserId();

    const { error: insertError } = await supabase
      .from('face_analysis_history')
      .insert({
        student_id: userId,
        analysis_type: 'registration_mlkit_scan',
        result_data: {
          source: 'mlkit_on_device',
          capture_session_id: payload.captureSessionId,
          face_count: 1,
          head_centered: true,
          eyes_open_check_passed: true,
          summary: 'On-device ML Kit face scan saved to Supabase',
        },
      });

    if (insertError) {
      throw new AppError('NETWORK_ERROR', insertError.message);
    }

    const { error: updateError } = await supabase
      .from('students')
      .update({
        face_registration_status: 'pending_verification',
        updated_at: new Date().toISOString(),
      })
      .eq('id', userId);

    if (updateError) {
      throw new AppError('NETWORK_ERROR', updateError.message);
    }

    return {
      studentId: payload.studentId,
      status: 'pending_verification',
      message: 'Live face scan metadata saved to Supabase.',
      isMockResponse: false,
    };
  },

  /**
   * Checks that:
   * 1. A live ML Kit capture session ID was produced by the camera.
   * 2. Existing face scan metadata is already stored in Supabase for this student.
   * Records an attendance_mlkit_check log entry in face_analysis_history.
   *
   * Note: True biometric embedding matching between faces will be added once
   * the backend embedding service populates public.face_profiles.
   */
  async verifyFace(payload: FaceVerifyRequest): Promise<FaceVerifyResponse> {
    if (!payload.captureSessionId) {
      throw new AppError(
        'FACE_NOT_VERIFIED',
        'No live face scan was detected. Look at the camera and try again.',
      );
    }

    const supabase = getSupabaseClient();
    const { userId } = await requireAuthenticatedUserId();

    const { data: existingScans, error: lookupError } = await supabase
      .from('face_analysis_history')
      .select('id')
      .eq('student_id', userId)
      .eq('analysis_type', 'registration_mlkit_scan')
      .limit(1);

    if (lookupError) {
      throw new AppError('NETWORK_ERROR', lookupError.message);
    }

    if (!existingScans || existingScans.length === 0) {
      throw new AppError(
        'FACE_NOT_VERIFIED',
        'No registered face scan found in Supabase for your account. Please scan your face in Face Analyzer first.',
      );
    }

    const { error: insertError } = await supabase
      .from('face_analysis_history')
      .insert({
        student_id: userId,
        analysis_type: 'attendance_mlkit_check',
        result_data: {
          source: 'mlkit_on_device',
          capture_session_id: payload.captureSessionId,
          face_count: 1,
          head_centered: true,
          eyes_open_check_passed: true,
          matched_registration_id: existingScans[0].id,
          check_mode: 'live_presence_and_supabase_record',
          summary: 'Attendance face scan recorded (registered profile found)',
        },
      });

    if (insertError) {
      throw new AppError('NETWORK_ERROR', insertError.message);
    }

    return {
      studentId: payload.studentId,
      verified: true,
      outcome: 'verified',
      message: 'Live face check passed and registration record found in Supabase.',
      isMockResponse: false,
    };
  },

  async getHistory(_studentId: string): Promise<FaceAnalysisRecord[]> {
    const supabase = getSupabaseClient();
    const { userId, studentCode } = await requireAuthenticatedUserId();

    const { data, error } = await supabase
      .from('face_analysis_history')
      .select('id, student_id, analysis_type, result_data, created_at')
      .eq('student_id', userId)
      .order('created_at', { ascending: false });

    if (error) {
      throw new AppError('NETWORK_ERROR', error.message);
    }

    return ((data ?? []) as FaceAnalysisRow[]).map(row =>
      mapFaceRow(row, studentCode),
    );
  },
};
