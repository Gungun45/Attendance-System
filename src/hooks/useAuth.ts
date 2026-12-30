import { useCallback } from 'react';
import {
  bootstrapAuth,
  clearAuthError,
  clearPasswordResetMessage,
  loginStudent,
  logoutStudent,
  registerStudent,
  requestPasswordReset,
  setPendingRegistrationFaceScan,
  updateProfileDetails,
  useAppDispatch,
  useAppSelector,
} from '../redux';
import type {
  ForgotPasswordRequest,
  LoginRequest,
  RegisterRequest,
  RegistrationFaceScanSnapshot,
  UpdateProfileRequest,
} from '../types';

export function useAuth() {
  const dispatch = useAppDispatch();
  const auth = useAppSelector(state => state.auth);

  const bootstrap = useCallback(() => dispatch(bootstrapAuth()), [dispatch]);
  const login = useCallback(
    (payload: LoginRequest) => dispatch(loginStudent(payload)),
    [dispatch],
  );
  const register = useCallback(
    (payload: RegisterRequest) => dispatch(registerStudent(payload)),
    [dispatch],
  );
  const forgotPassword = useCallback(
    (payload: ForgotPasswordRequest) => dispatch(requestPasswordReset(payload)),
    [dispatch],
  );
  const updateProfile = useCallback(
    (payload: UpdateProfileRequest) => dispatch(updateProfileDetails(payload)),
    [dispatch],
  );
  const logout = useCallback(() => dispatch(logoutStudent()), [dispatch]);
  const clearError = useCallback(() => dispatch(clearAuthError()), [dispatch]);
  const setRegistrationFaceScan = useCallback(
    (snapshot: RegistrationFaceScanSnapshot | null) =>
      dispatch(setPendingRegistrationFaceScan(snapshot)),
    [dispatch],
  );
  const clearResetMessage = useCallback(
    () => dispatch(clearPasswordResetMessage()),
    [dispatch],
  );

  return {
    ...auth,
    isAuthenticated: auth.status === 'authenticated' && Boolean(auth.student),
    isLoading: auth.status === 'loading',
    bootstrap,
    login,
    register,
    forgotPassword,
    updateProfile,
    logout,
    clearError,
    clearResetMessage,
    setRegistrationFaceScan,
  };
}
