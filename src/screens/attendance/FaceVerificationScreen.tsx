import React, { useCallback, useState } from 'react';
import { Alert, StatusBar, StyleSheet, Text, View } from 'react-native';
import { useIsFocused } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { CheckCircle2, Info, MapPin, ScanFace } from 'lucide-react-native';
import {
  AppButton,
  AppCard,
  AppHeader,
  LiveFaceScanner,
  ScreenContainer,
  type FaceDetectionSnapshot,
} from '../../components';
import { colors, spacing, typography } from '../../constants';
import { useAttendance, useAuth } from '../../hooks';
import type { AttendanceStackParamList } from '../../types';
import { createDemoId } from '../../utils';

type Props = NativeStackScreenProps<
  AttendanceStackParamList,
  'FaceVerification'
>;

export function FaceVerificationScreen({ navigation, route }: Props) {
  const {
    locationVerified,
    distanceLabel,
    latitude,
    longitude,
    sessionId,
    className,
    classCode,
  } = route.params;
  const isFocused = useIsFocused();
  const { student } = useAuth();
  const { markAttendance, loading: attendanceLoading } = useAttendance();

  const [detection, setDetection] = useState<FaceDetectionSnapshot>({
    faceCount: 0,
    headCentered: false,
    eyesOpenCheckPassed: null,
    isReady: false,
    statusMessage: 'Looking for your face...',
  });

  const handleCameraError = useCallback((error: Error) => {
    Alert.alert('Camera / Face Detection Error', error.message);
  }, []);

  const handleVerifyAndMark = async () => {
    if (!student) {
      Alert.alert('Session Error', 'Please sign in again.');
      return;
    }

    if (!detection.isReady || detection.faceCount !== 1) {
      Alert.alert(
        'Face Not Ready',
        detection.statusMessage || 'Center one face inside the frame first.',
      );
      return;
    }

    const markAction = await markAttendance({
      studentId: student.studentId,
      locationVerified,
      faceVerified: false,
      latitude: latitude ?? null,
      longitude: longitude ?? null,
      sessionId: sessionId ?? null,
      captureSessionId: createDemoId('mlkit_verify'),
      detectionSnapshot: {
        faceCount: detection.faceCount,
        headCentered: detection.headCentered,
        eyesOpenCheckPassed: detection.eyesOpenCheckPassed,
      },
      markedAt: new Date().toISOString(),
    });

    if (markAction.meta.requestStatus === 'rejected') {
      Alert.alert(
        'Attendance Save Error',
        typeof markAction.payload === 'string'
          ? markAction.payload
          : 'Could not mark attendance in Supabase.',
      );
      return;
    }

    if (
      markAction.payload &&
      typeof markAction.payload === 'object' &&
      'record' in markAction.payload
    ) {
      navigation.replace('AttendanceSuccess', {
        recordId: markAction.payload.record.id,
      });
    }
  };

  return (
    <ScreenContainer
      backgroundColor={colors.white}
      header={
        <AppHeader
          title="Face Verification"
          subtitle={
            classCode && className
              ? `${classCode} — ${className}`
              : 'Scan face to mark Present'
          }
          onBack={() => navigation.goBack()}
        />
      }
    >
      <StatusBar barStyle="dark-content" backgroundColor={colors.white} />

      <AppCard
        style={[
          styles.stepCard,
          locationVerified ? styles.stepCardVerified : styles.stepCardOptional,
        ]}
      >
        <View style={styles.stepRow}>
          <MapPin
            size={18}
            color={locationVerified ? colors.success : colors.primary}
          />
          <Text
            style={[
              styles.stepText,
              locationVerified
                ? styles.stepTextVerified
                : styles.stepTextOptional,
            ]}
          >
            Location: {distanceLabel}
          </Text>
          {locationVerified ? (
            <CheckCircle2 size={18} color={colors.success} />
          ) : (
            <Info size={18} color={colors.primary} />
          )}
        </View>
      </AppCard>

      <LiveFaceScanner
        isActive={isFocused}
        onStatusChange={setDetection}
        onError={handleCameraError}
      />

      <View style={styles.actions}>
        <AppButton
          label="Verify Face & Mark Present"
          onPress={handleVerifyAndMark}
          loading={attendanceLoading}
          disabled={!detection.isReady}
          leftIcon={<ScanFace size={18} color={colors.white} />}
        />
        <AppButton
          label="Cancel"
          variant="ghost"
          size="md"
          onPress={() => navigation.goBack()}
        />
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  stepCard: {
    marginBottom: spacing.lg,
  },
  stepCardVerified: {
    backgroundColor: colors.successSoft,
    borderColor: colors.successBorder,
  },
  stepCardOptional: {
    backgroundColor: colors.primarySoft,
    borderColor: colors.primaryBorder,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  stepText: {
    ...typography.caption,
    fontWeight: '600',
    flex: 1,
  },
  stepTextVerified: {
    color: colors.success,
  },
  stepTextOptional: {
    color: colors.primary,
  },
  actions: {
    marginTop: spacing.xl,
    gap: spacing.sm,
  },
});
