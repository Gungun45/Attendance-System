import axios, { type AxiosError } from 'axios';
import { API_CONFIG } from '../../constants';
import { AppError } from '../../utils';

let authTokenGetter: () => string | null = () => null;

export function setAuthTokenGetter(getter: () => string | null): void {
  authTokenGetter = getter;
}

export const httpClient = axios.create({
  baseURL: API_CONFIG.BASE_URL,
  timeout: API_CONFIG.TIMEOUT_MS,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

httpClient.interceptors.request.use(config => {
  if (!config.baseURL) {
    return Promise.reject(
      new AppError(
        'API_NOT_CONFIGURED',
        'Backend API base URL is not configured yet. Using local mock mode.',
      ),
    );
  }

  const token = authTokenGetter();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

httpClient.interceptors.response.use(
  response => response,
  (error: unknown) => {
    if (error instanceof AppError) {
      return Promise.reject(error);
    }

    if (axios.isAxiosError(error)) {
      return Promise.reject(normalizeAxiosError(error));
    }

    return Promise.reject(
      new AppError('UNKNOWN_ERROR', 'An unexpected network error occurred.'),
    );
  },
);

function normalizeAxiosError(
  error: AxiosError<{ message?: string; fieldErrors?: Record<string, string> }>,
): AppError {
  if (!error.response) {
    return new AppError(
      'NETWORK_ERROR',
      'Unable to reach the server. Check your internet connection.',
    );
  }

  const status = error.response.status;
  const serverMessage = error.response.data?.message;
  const fieldErrors = error.response.data?.fieldErrors;

  if (status === 401) {
    return new AppError(
      'UNAUTHORIZED',
      serverMessage || 'Your session has expired. Please sign in again.',
      { statusCode: status },
    );
  }

  return new AppError(
    status === 422 || status === 400 ? 'VALIDATION_ERROR' : 'UNKNOWN_ERROR',
    serverMessage || 'Request failed. Please try again.',
    { statusCode: status, fieldErrors },
  );
}
