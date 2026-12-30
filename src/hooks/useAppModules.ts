import { useCallback } from 'react';
import {
  clearAttendanceError,
  clearFaceError,
  completeOnboarding,
  hydrateSettings,
  loadAttendanceData,
  loadFaceHistory,
  markStudentAttendance,
  setLocationAccessEnabled,
  setNotificationsEnabled,
  submitFaceRegistration,
  submitFaceVerification,
  useAppDispatch,
  useAppSelector,
  verifyStudentLocation,
} from '../redux';
import type {
  FaceRegisterRequest,
  FaceVerifyRequest,
  MarkAttendanceRequest,
  VerifyLocationRequest,
} from '../types';

export function useFace() {
  const dispatch = useAppDispatch();
  const face = useAppSelector(state => state.face);

  const loadHistory = useCallback(
    (studentId: string) => dispatch(loadFaceHistory(studentId)),
    [dispatch],
  );
  const registerFace = useCallback(
    (payload: FaceRegisterRequest) => dispatch(submitFaceRegistration(payload)),
    [dispatch],
  );
  const verifyFace = useCallback(
    (payload: FaceVerifyRequest) => dispatch(submitFaceVerification(payload)),
    [dispatch],
  );
  const clearError = useCallback(() => dispatch(clearFaceError()), [dispatch]);

  return { ...face, loadHistory, registerFace, verifyFace, clearError };
}

export function useAttendance() {
  const dispatch = useAppDispatch();
  const attendance = useAppSelector(state => state.attendance);

  const loadData = useCallback(
    (studentId: string) => dispatch(loadAttendanceData(studentId)),
    [dispatch],
  );
  const verifyLocation = useCallback(
    (payload: VerifyLocationRequest) => dispatch(verifyStudentLocation(payload)),
    [dispatch],
  );
  const markAttendance = useCallback(
    (payload: MarkAttendanceRequest) => dispatch(markStudentAttendance(payload)),
    [dispatch],
  );
  const clearError = useCallback(
    () => dispatch(clearAttendanceError()),
    [dispatch],
  );

  return {
    ...attendance,
    loadData,
    verifyLocation,
    markAttendance,
    clearError,
  };
}

export function useSettings() {
  const dispatch = useAppDispatch();
  const settings = useAppSelector(state => state.settings);

  const hydrate = useCallback(() => dispatch(hydrateSettings()), [dispatch]);
  const toggleNotifications = useCallback(
    (enabled: boolean) => dispatch(setNotificationsEnabled(enabled)),
    [dispatch],
  );
  const toggleLocationAccess = useCallback(
    (enabled: boolean) => dispatch(setLocationAccessEnabled(enabled)),
    [dispatch],
  );
  const finishOnboarding = useCallback(
    () => dispatch(completeOnboarding()),
    [dispatch],
  );

  return {
    ...settings,
    hydrate,
    toggleNotifications,
    toggleLocationAccess,
    finishOnboarding,
  };
}
