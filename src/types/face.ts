export type FaceVerificationOutcome =
  | 'awaiting_sdk'
  | 'not_registered'
  | 'mock_pending_review'
  | 'verified'
  | 'rejected';

export interface FaceAnalysisRecord {
  id: string;
  studentId: string;
  analyzedAt: string;
  status: FaceVerificationOutcome;
  summary: string;
  lightingLabel: 'Good' | 'Fair' | 'Low' | 'Unknown';
  framingLabel: 'Centered' | 'Adjusted' | 'Unknown';
  notes: string;
  isMockRecord: boolean;
}

export interface FaceRegisterRequest {
  studentId: string;
  /**
   * Placeholder reference for a future on-device ML Kit / secure server pipeline.
   * Never pass raw facial images into local application storage.
   */
  captureSessionId: string;
}

export interface FaceRegisterResponse {
  studentId: string;
  status: 'pending_verification' | 'registered';
  message: string;
  isMockResponse: boolean;
}

export interface FaceVerifyRequest {
  studentId: string;
  captureSessionId: string;
}

export interface FaceVerifyResponse {
  studentId: string;
  verified: boolean;
  outcome: FaceVerificationOutcome;
  message: string;
  isMockResponse: boolean;
}

export interface FaceRepository {
  registerFace(payload: FaceRegisterRequest): Promise<FaceRegisterResponse>;
  verifyFace(payload: FaceVerifyRequest): Promise<FaceVerifyResponse>;
  getHistory(studentId: string): Promise<FaceAnalysisRecord[]>;
}
