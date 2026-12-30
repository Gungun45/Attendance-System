import { API_ENDPOINTS } from '../../constants';
import type {
  ApiResponse,
  AuthRepository,
  ForgotPasswordRequest,
  ForgotPasswordResponse,
  LoginRequest,
  LoginResponse,
  RegisterRequest,
  RegisterResponse,
} from '../../types';
import { appDataStorage } from '../storage/appDataStorage';
import { httpClient } from './httpClient';

/**
 * Future backend implementation of AuthRepository.
 * Enable this in repositoryFactory once the backend API is deployed.
 */
export const apiAuthRepository: AuthRepository = {
  async login(payload: LoginRequest): Promise<LoginResponse> {
    const response = await httpClient.post<ApiResponse<LoginResponse>>(
      API_ENDPOINTS.AUTH.LOGIN,
      payload,
    );
    appDataStorage.saveSession(response.data.data.session);
    return response.data.data;
  },

  async register(payload: RegisterRequest): Promise<RegisterResponse> {
    const response = await httpClient.post<ApiResponse<RegisterResponse>>(
      API_ENDPOINTS.AUTH.REGISTER,
      payload,
    );
    appDataStorage.saveSession(response.data.data.session);
    return response.data.data;
  },

  async requestPasswordReset(
    payload: ForgotPasswordRequest,
  ): Promise<ForgotPasswordResponse> {
    const response = await httpClient.post<ApiResponse<ForgotPasswordResponse>>(
      API_ENDPOINTS.AUTH.FORGOT_PASSWORD,
      payload,
    );
    return response.data.data;
  },

  async restoreSession(): Promise<LoginResponse | null> {
    const session = appDataStorage.getSession();
    if (!session) {
      return null;
    }
    const isExpired = new Date(session.expiresAt).getTime() <= Date.now();
    if (isExpired) {
      appDataStorage.clearSession();
      return null;
    }
    // Backend /api/auth/me hydration can be added when backend is ready.
    return null;
  },

  async logout(): Promise<void> {
    appDataStorage.clearSession();
  },
};
