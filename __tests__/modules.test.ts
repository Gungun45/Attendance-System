import { appDataStorage, mmkvStorage } from '../src/services';
import { mockAttendanceRepository } from '../src/services/repositories/mockAttendanceRepository';
import { mockFaceRepository } from '../src/services/repositories/mockFaceRepository';

describe('faceRepository (no mock results)', () => {
  beforeEach(() => {
    mmkvStorage.clearAll();
  });

  it('throws an explicit backend-required error instead of faking verification', async () => {
    await expect(
      mockFaceRepository.verifyFace({
        studentId: 'STU-2026-1001',
        captureSessionId: 'mlkit_cap_1',
      }),
    ).rejects.toThrow(/backend api/i);
  });

  it('requires a live capture session before registering face status', async () => {
    await expect(
      mockFaceRepository.registerFace({
        studentId: 'STU-2026-1001',
        captureSessionId: '',
      }),
    ).rejects.toThrow(/live face scan/i);

    const reg = await mockFaceRepository.registerFace({
      studentId: 'STU-2026-1001',
      captureSessionId: 'mlkit_cap_2',
    });
    expect(reg.status).toBe('pending_verification');
    expect(reg.isMockResponse).toBe(false);
    expect(appDataStorage.getFaceAnalysisHistory('STU-2026-1001')).toHaveLength(
      1,
    );
  });
});

describe('attendanceRepository (no mock results)', () => {
  beforeEach(() => {
    mmkvStorage.clearAll();
  });

  it('throws an error when admin campus geofence is not configured', async () => {
    await expect(
      mockAttendanceRepository.verifyLocation({
        studentId: 'STU-2026-1001',
        latitude: 28.6139,
        longitude: 77.209,
      }),
    ).rejects.toThrow(/not configured/i);
  });

  it('requires face verification even when location is optional', async () => {
    await expect(
      mockAttendanceRepository.markAttendance({
        studentId: 'STU-2026-1001',
        locationVerified: false,
        faceVerified: false,
        markedAt: new Date().toISOString(),
      }),
    ).rejects.toThrow(/face verification must succeed/i);

    await expect(
      mockAttendanceRepository.markAttendance({
        studentId: 'STU-2026-1001',
        locationVerified: false,
        faceVerified: true,
        markedAt: new Date().toISOString(),
      }),
    ).rejects.toThrow(/not connected yet/i);
  });
});
