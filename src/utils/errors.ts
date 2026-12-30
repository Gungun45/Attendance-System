import type { FieldErrors } from '../types';

export type AppErrorCode =
  | 'VALIDATION_ERROR'
  | 'INVALID_CREDENTIALS'
  | 'DUPLICATE_EMAIL'
  | 'DUPLICATE_STUDENT_ID'
  | 'PERMISSION_DENIED'
  | 'PERMISSION_BLOCKED'
  | 'LOCATION_UNAVAILABLE'
  | 'CAMERA_UNAVAILABLE'
  | 'GEOFENCE_NOT_CONFIGURED'
  | 'FACE_NOT_VERIFIED'
  | 'EMAIL_CONFIRMATION_REQUIRED'
  | 'NETWORK_ERROR'
  | 'API_NOT_CONFIGURED'
  | 'UNAUTHORIZED'
  | 'UNKNOWN_ERROR';

export class AppError extends Error {
  public readonly code: AppErrorCode;
  public readonly fieldErrors?: FieldErrors;
  public readonly statusCode?: number;

  constructor(
    code: AppErrorCode,
    message: string,
    options?: { fieldErrors?: FieldErrors; statusCode?: number },
  ) {
    super(message);
    this.name = 'AppError';
    this.code = code;
    this.fieldErrors = options?.fieldErrors;
    this.statusCode = options?.statusCode;
  }
}

export function getErrorMessage(error: unknown): string {
  if (error instanceof AppError) {
    return error.message;
  }
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return 'Something went wrong. Please try again.';
}

export function getFieldErrors(error: unknown): FieldErrors {
  if (error instanceof AppError && error.fieldErrors) {
    return error.fieldErrors;
  }
  return {};
}
