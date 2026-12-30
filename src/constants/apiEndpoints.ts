/**
 * Backend API configuration and endpoint contracts.
 * No real backend URL is hardcoded until the backend service is deployed.
 */
export const API_CONFIG = {
  BASE_URL: '',
  TIMEOUT_MS: 15000,
  USE_MOCK_REPOSITORIES: true,
} as const;

export const API_ENDPOINTS = {
  AUTH: {
    REGISTER: '/api/auth/register',
    LOGIN: '/api/auth/login',
    FORGOT_PASSWORD: '/api/auth/forgot-password',
  },
  FACE: {
    REGISTER: '/api/face/register',
    VERIFY: '/api/face/verify',
    HISTORY: (studentId: string) =>
      `/api/face/history/${encodeURIComponent(studentId)}`,
  },
  ATTENDANCE: {
    VERIFY_LOCATION: '/api/attendance/verify-location',
    MARK: '/api/attendance/mark',
    HISTORY: (studentId: string) =>
      `/api/attendance/history/${encodeURIComponent(studentId)}`,
  },
} as const;
