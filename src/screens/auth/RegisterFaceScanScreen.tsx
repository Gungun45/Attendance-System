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
import { useAuth } from '../../hooks';
import type { AuthStackParamList } from '../../types';

type Props = NativeStackScreenProps<AuthStackParamList, 'RegisterFaceScan'>;

export function RegisterFaceScanScreen({ navigation }: Props) {
  const isFocused = useIsFocused();
  const { setRegistrationFaceScan } = useAuth();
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

  const handleConfirmScan = () => {
    if (!detection.isReady || detection.faceCount !== 1) {
      Alert.alert(
        'Face Not Ready',
        detection.statusMessage ||
          'Position one face clearly in the frame before capturing.',
      );
      return;
    }

    setRegistrationFaceScan({
      scannedAt: new Date().toISOString(),
      faceCount: detection.faceCount,
      headCentered: detection.headCentered,
      eyesOpenCheckPassed: detection.eyesOpenCheckPassed,
      source: 'mlkit_on_device',
    });
    navigation.goBack();
  };

  return (
    <ScreenContainer
      backgroundColor={colors.white}
      header={
        <AppHeader
          title="Scan Face (Optional)"
          subtitle="Live Google ML Kit detection"
          onBack={() => navigation.goBack()}
        />
      }
    >
      <StatusBar barStyle="dark-content" backgroundColor={colors.white} />

      <Text style={styles.subtitle}>
        Look straight into the front camera with good lighting. No raw photo is
        stored in local app storage.
      </Text>

      <LiveFaceScanner
        isActive={isFocused}
        onStatusChange={setDetection}
        onError={handleCameraError}
      />

      <View style={styles.checksCard}>
        <View style={styles.checkRow}>
          <CheckCircle2
            size={18}
            color={
              detection.faceCount === 1 ? colors.success : colors.textDisabled
            }
          />
          <Text style={styles.checkText}>
            Single face detected ({detection.faceCount})
          </Text>
        </View>
        <View style={styles.checkRow}>
          <CheckCircle2
            size={18}
            color={detection.headCentered ? colors.success : colors.textDisabled}
          />
          <Text style={styles.checkText}>Head centered</Text>
        </View>
        <View style={styles.checkRow}>
          <CheckCircle2
            size={18}
            color={
              detection.eyesOpenCheckPassed === true
                ? colors.success
                : colors.textDisabled
            }
          />
          <Text style={styles.checkText}>Eyes open</Text>
        </View>
      </View>

      <View style={styles.actions}>
        <AppButton
          label="Use This Face Scan"
          onPress={handleConfirmScan}
          disabled={!detection.isReady}
        />
        <AppButton
          label="Skip Face Scan"
          variant="ghost"
          size="md"
          onPress={() => navigation.goBack()}
        />
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  subtitle: {
    ...typography.caption,
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: spacing.lg,
    lineHeight: 20,
  },
  checksCard: {
    marginTop: spacing.xl,
    marginBottom: spacing.xl,
    padding: spacing.lg,
    borderRadius: 16,
    backgroundColor: colors.primaryTint,
    borderWidth: 1,
    borderColor: colors.primaryBorder,
    gap: spacing.sm,
  },
  checkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  checkText: {
    ...typography.bodyMedium,
    color: colors.textPrimary,
  },
  actions: {
    gap: spacing.sm,
  },
});
