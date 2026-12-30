import React, { useCallback, useState } from 'react';
import { Alert, StatusBar, StyleSheet, Text, View } from 'react-native';
import { useIsFocused } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import {
  AppButton,
  AppHeader,
  LiveFaceScanner,
  ScreenContainer,
  type FaceDetectionSnapshot,
} from '../../components';
import { colors, spacing, typography } from '../../constants';
import { useAuth, useFace } from '../../hooks';
import type { FaceAnalyzerStackParamList } from '../../types';
import { createDemoId } from '../../utils';

type Props = NativeStackScreenProps<FaceAnalyzerStackParamList, 'FaceScanning'>;

export function FaceScanningScreen({ navigation, route }: Props) {
  const { purpose } = route.params;
  const isFocused = useIsFocused();
  const { student } = useAuth();
  const { registerFace, verifyFace, loading } = useFace();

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

  const handleProceed = async () => {
    if (!student) {
      Alert.alert('Session Error', 'Please sign in again.');
      return;
    }

    if (!detection.isReady || detection.faceCount !== 1) {
      Alert.alert(
        'Face Not Detected',
        detection.statusMessage || 'Center one face inside the frame first.',
      );
      return;
    }

    const captureSessionId = createDemoId('mlkit_cap');
    const action =
      purpose === 'register'
        ? await registerFace({ studentId: student.studentId, captureSessionId })
        : await verifyFace({ studentId: student.studentId, captureSessionId });

    if (action.meta.requestStatus === 'rejected') {
      Alert.alert(
        purpose === 'register'
          ? 'Face Registration Error'
          : 'Face Verification Error',
        typeof action.payload === 'string'
          ? action.payload
          : 'Face operation failed.',
      );
      return;
    }

    if (
      action.payload &&
      typeof action.payload === 'object' &&
      'history' in action.payload &&
      action.payload.history[0]
    ) {
      navigation.replace('AnalysisResult', {
        recordId: action.payload.history[0].id,
        purpose,
      });
    }
  };

  return (
    <ScreenContainer
      backgroundColor={colors.white}
      header={
        <AppHeader
          title={purpose === 'register' ? 'Register Face' : 'Verify Face'}
          onBack={() => navigation.goBack()}
        />
      }
    >
      <StatusBar barStyle="dark-content" backgroundColor={colors.white} />

      <View style={styles.content}>
        <Text style={styles.title}>
          {purpose === 'register' ? 'Scan Your Face' : 'Face Verification'}
        </Text>
        <Text style={styles.subtitle}>{detection.statusMessage}</Text>

        <LiveFaceScanner
          isActive={isFocused}
          onStatusChange={setDetection}
          onError={handleCameraError}
        />

        <View style={styles.buttonWrap}>
          <AppButton
            label={
              purpose === 'register'
                ? 'Submit Face Scan'
                : 'Verify Face With Server'
            }
            onPress={handleProceed}
            loading={loading}
            disabled={!detection.isReady}
          />
        </View>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  content: {
    flex: 1,
    alignItems: 'center',
    paddingTop: spacing.md,
  },
  title: {
    ...typography.title,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  subtitle: {
    ...typography.caption,
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: spacing.lg,
  },
  buttonWrap: {
    width: '100%',
    marginTop: spacing.xl,
  },
});
