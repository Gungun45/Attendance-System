import React, { useCallback, useState } from 'react';
import { Alert, StatusBar, StyleSheet, Text, View } from 'react-native';
import { useIsFocused } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { CheckCircle2 } from 'lucide-react-native';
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

type Props = NativeStackScreenProps<
  FaceAnalyzerStackParamList,
  'FaceRegistration'
>;

export function FaceRegistrationScreen({ navigation }: Props) {
  const isFocused = useIsFocused();
  const { student } = useAuth();
  const { registerFace, loading } = useFace();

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

  const handleCapture = async () => {
    if (!student) {
      Alert.alert('Session Error', 'Please sign in again to register your face.');
      return;
    }

    if (!detection.isReady || detection.faceCount !== 1) {
      Alert.alert(
        'Face Not Ready',
        detection.statusMessage ||
          'Keep one face centered in the frame with eyes open.',
      );
      return;
    }

    const action = await registerFace({
      studentId: student.studentId,
      captureSessionId: createDemoId('mlkit_cap'),
    });

    if (action.meta.requestStatus === 'rejected') {
      Alert.alert(
        'Face Registration Error',
        typeof action.payload === 'string'
          ? action.payload
          : 'Could not save face registration status.',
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
        purpose: 'register',
      });
    }
  };

  return (
    <ScreenContainer
      backgroundColor={colors.white}
      header={
        <AppHeader
          title="Face Registration"
          subtitle="Live Google ML Kit scan"
          onBack={() => navigation.goBack()}
        />
      }
    >
      <StatusBar barStyle="dark-content" backgroundColor={colors.white} />

      <Text style={styles.subtitle}>
        Look at the camera and keep your face centered in the frame
      </Text>

      <LiveFaceScanner
        isActive={isFocused}
        onStatusChange={setDetection}
        onError={handleCameraError}
      />

      <View style={styles.checklist}>
        <View style={styles.checkRow}>
          <CheckCircle2
            size={20}
            color={
              detection.faceCount === 1 ? colors.success : colors.textDisabled
            }
          />
          <Text style={styles.checkLabel}>
            Single face in frame ({detection.faceCount})
          </Text>
        </View>
        <View style={styles.checkRow}>
          <CheckCircle2
            size={20}
            color={detection.headCentered ? colors.success : colors.textDisabled}
          />
          <Text style={styles.checkLabel}>Head centered</Text>
        </View>
        <View style={styles.checkRow}>
          <CheckCircle2
            size={20}
            color={
              detection.eyesOpenCheckPassed === true
                ? colors.success
                : colors.textDisabled
            }
          />
          <Text style={styles.checkLabel}>Eyes open</Text>
        </View>
      </View>

      <AppButton
        label="Save Face Scan"
        onPress={handleCapture}
        loading={loading}
        disabled={!detection.isReady}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  subtitle: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: spacing.xs,
    marginBottom: spacing.lg,
    lineHeight: 22,
  },
  checklist: {
    marginTop: spacing.xl,
    marginBottom: spacing.xl,
    alignSelf: 'center',
    gap: spacing.md,
  },
  checkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  checkLabel: {
    ...typography.bodyMedium,
    color: colors.textPrimary,
  },
});
