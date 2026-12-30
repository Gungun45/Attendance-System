import type { NavigatorScreenParams } from '@react-navigation/native';

export type AuthStackParamList = {
  Onboarding: undefined;
  Login: undefined;
  Register: undefined;
  RegisterFaceScan: undefined;
  ForgotPassword: { initialEmail?: string } | undefined;
};

export type FaceAnalyzerStackParamList = {
  FaceAnalyzerHome: undefined;
  FaceRegistration: { mode?: 'register' | 'update' } | undefined;
  FaceScanning: { purpose: 'register' | 'verify'; returnToAttendance?: boolean };
  AnalysisResult: {
    recordId: string;
    purpose: 'register' | 'verify';
  };
  AnalysisHistory: undefined;
  AnalysisDetails: { recordId: string };
};

export type AttendanceStackParamList = {
  AttendanceHome: undefined;
  LocationVerification:
    | {
        sessionId?: string;
        locationId?: string;
        className?: string;
        classCode?: string;
        locationName?: string;
        radiusMeters?: number;
        closesAt?: string;
      }
    | undefined;
  FaceVerification: {
    locationVerified: boolean;
    distanceLabel: string;
    latitude?: number | null;
    longitude?: number | null;
    sessionId?: string;
    className?: string;
    classCode?: string;
  };
  AttendanceSuccess: { recordId: string };
  AttendanceHistory: undefined;
  MonthlyCalendar: { initialMonthIso?: string } | undefined;
};

export type ProfileStackParamList = {
  ProfileHome: undefined;
  EditProfile: undefined;
  Settings: undefined;
};

export type MainTabParamList = {
  HomeTab: undefined;
  FaceAnalyzerTab: NavigatorScreenParams<FaceAnalyzerStackParamList> | undefined;
  AttendanceTab: NavigatorScreenParams<AttendanceStackParamList> | undefined;
  ProfileTab: NavigatorScreenParams<ProfileStackParamList> | undefined;
};

export type RootStackParamList = {
  Splash: undefined;
  Auth: undefined;
  Main: undefined;
};
