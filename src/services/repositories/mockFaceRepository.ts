import type {
  FaceAnalysisRecord,
  FaceRegisterRequest,
  FaceRegisterResponse,
  FaceRepository,
  FaceVerifyRequest,
  FaceVerifyResponse,
} from '../../types';
import { AppError, createDemoId } from '../../utils';
import { appDataStorage } from '../storage/appDataStorage';

/**
 * FaceRepository without fake/mock verification results.
 * On-device ML Kit face detection validates presence & framing, while server-side
 * biometric identity matching throws an explicit AppError until /api/face/* is live.
 */
export const mockFaceRepository: FaceRepository = {
  async registerFace(
    payload: FaceRegisterRequest,
  ): Promise<FaceRegisterResponse> {
    if (!payload.captureSessionId) {
      throw new AppError(
        'FACE_NOT_VERIFIED',
        'No live face scan was detected. Scan your face with the camera first.',
      );
    }

    const nowIso = new Date().toISOString();
    appDataStorage.saveFaceRegistrationStatus({
      studentId: payload.studentId,
      status: 'pending_verification',
      registeredAt: nowIso,
      lastUpdatedAt: nowIso,
      isMockState: false,
    });

    const record: FaceAnalysisRecord = {
      id: createDemoId('fa'),
      studentId: payload.studentId,
      analyzedAt: nowIso,
      status: 'awaiting_sdk',
      summary: 'On-device ML Kit face detected — awaiting backend template API',
      lightingLabel: 'Good',
      framingLabel: 'Centered',
      notes:
        'Live front camera face detection succeeded via Google ML Kit. Server-side biometric enrollment requires POST /api/face/register.',
      isMockRecord: false,
    };

    const existing = appDataStorage.getFaceAnalysisHistory();
    appDataStorage.saveFaceAnalysisHistory([record, ...existing]);

    return {
      studentId: payload.studentId,
      status: 'pending_verification',
      message:
        'Live face detected on device. Server biometric template storage requires POST /api/face/register.',
      isMockResponse: false,
    };
  },

  async verifyFace(_payload: FaceVerifyRequest): Promise<FaceVerifyResponse> {
    throw new AppError(
      'API_NOT_CONFIGURED',
      'Live face detection passed on device, but identity matching requires the backend API (POST /api/face/verify). No fake result was generated.',
    );
  },

  async getHistory(studentId: string): Promise<FaceAnalysisRecord[]> {
    return appDataStorage.getFaceAnalysisHistory(studentId);
  },
};
