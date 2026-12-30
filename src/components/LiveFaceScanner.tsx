import React, { useCallback, useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import {
  useCameraDevice,
  useCameraPermission,
} from 'react-native-vision-camera';
import {
  Camera as FaceDetectorCamera,
  type Face,
} from 'react-native-vision-camera-face-detector';
import { AlertCircle, CameraOff, CheckCircle2 } from 'lucide-react-native';
import { colors, radii, spacing, typography } from '../constants';
import { openAppSettings } from '../services/location/locationService';
import { AppButton } from './AppButton';

export interface FaceDetectionSnapshot {
  faceCount: number;
  headCentered: boolean;
  eyesOpenCheckPassed: boolean | null;
  isReady: boolean;
  statusMessage: string;
}

export interface LiveFaceScannerProps {
  isActive: boolean;
  onStatusChange: (snapshot: FaceDetectionSnapshot) => void;
  onError: (error: Error) => void;
}

const EMPTY_SNAPSHOT: FaceDetectionSnapshot = {
  faceCount: 0,
  headCentered: false,
  eyesOpenCheckPassed: null,
  isReady: false,
  statusMessage: 'Looking for your face...',
};

interface MemoCameraProps {
  isActive: boolean;
  device: NonNullable<ReturnType<typeof useCameraDevice>>;
  onFacesDetected: (faces: Face[]) => void;
  onError: (error: Error) => void;
}

/**
 * Memoized wrapper avoids recreating the native ML Kit output when parent
 * status text updates on each detection cycle.
 */
const MemoizedFaceCamera = React.memo(function MemoizedFaceCameraImpl({
  isActive,
  device,
  onFacesDetected,
  onError,
}: MemoCameraProps) {
  return (
    <FaceDetectorCamera
      style={StyleSheet.absoluteFill}
      device={device}
      isActive={isActive}
      cameraFacing="front"
      mirrorMode="auto"
      resizeMode="cover"
      performanceMode="fast"
      runClassifications
      minFaceSize={0.2}
      onFacesDetected={onFacesDetected}
      onError={onError}
    />
  );
});

export function LiveFaceScanner({
  isActive,
  onStatusChange,
  onError,
}: LiveFaceScannerProps) {
  const { hasPermission, canRequestPermission, requestPermission } =
    useCameraPermission();
  const device = useCameraDevice('front');
  const [snapshot, setSnapshot] =
    useState<FaceDetectionSnapshot>(EMPTY_SNAPSHOT);
  const [permissionRequesting, setPermissionRequesting] = useState(false);

  const handleRequestCameraPermission = useCallback(async () => {
    if (!canRequestPermission) {
      openAppSettings();
      return;
    }
    setPermissionRequesting(true);
    try {
      const granted = await requestPermission();
      if (!granted) {
        onError(
          new Error(
            'Camera permission was denied. Please allow camera access to scan your face.',
          ),
        );
      }
    } catch (err) {
      onError(
        err instanceof Error
          ? err
          : new Error('Could not request camera permission.'),
      );
    } finally {
      setPermissionRequesting(false);
    }
  }, [canRequestPermission, onError, requestPermission]);

  useEffect(() => {
    if (!hasPermission && canRequestPermission) {
      handleRequestCameraPermission();
    }
  }, [hasPermission, canRequestPermission, handleRequestCameraPermission]);

  const handleFacesDetected = useCallback(
    (faces: Face[]) => {
      let next: FaceDetectionSnapshot;

      if (faces.length === 0) {
        next = {
          faceCount: 0,
          headCentered: false,
          eyesOpenCheckPassed: null,
          isReady: false,
          statusMessage: 'No face detected. Position your face in the frame.',
        };
      } else if (faces.length > 1) {
        next = {
          faceCount: faces.length,
          headCentered: false,
          eyesOpenCheckPassed: null,
          isReady: false,
          statusMessage: `${faces.length} faces detected. Keep only your face in frame.`,
        };
      } else {
        const face = faces[0];
        const headCentered =
          Math.abs(face.yawAngle) <= 22 &&
          Math.abs(face.pitchAngle) <= 22 &&
          Math.abs(face.rollAngle) <= 20;

        const hasEyeProb =
          typeof face.leftEyeOpenProbability === 'number' &&
          typeof face.rightEyeOpenProbability === 'number';
        const eyesOpenCheckPassed = hasEyeProb
          ? (face.leftEyeOpenProbability ?? 0) >= 0.45 &&
            (face.rightEyeOpenProbability ?? 0) >= 0.45
          : null;

        const isReady = headCentered && eyesOpenCheckPassed !== false;
        const statusMessage = !headCentered
          ? 'Look straight at the camera.'
          : eyesOpenCheckPassed === false
            ? 'Please keep both eyes open.'
            : 'Face detected clearly — ready to continue.';

        next = {
          faceCount: 1,
          headCentered,
          eyesOpenCheckPassed,
          isReady,
          statusMessage,
        };
      }

      setSnapshot(prev => {
        if (
          prev.faceCount === next.faceCount &&
          prev.headCentered === next.headCentered &&
          prev.eyesOpenCheckPassed === next.eyesOpenCheckPassed &&
          prev.isReady === next.isReady &&
          prev.statusMessage === next.statusMessage
        ) {
          return prev;
        }
        return next;
      });
      onStatusChange(next);
    },
    [onStatusChange],
  );

  if (!hasPermission) {
    return (
      <View style={styles.fallbackFrame}>
        <CameraOff size={42} color={colors.error} />
        <Text style={styles.fallbackTitle}>Camera Permission Required</Text>
        <Text style={styles.fallbackSubtitle}>
          {canRequestPermission
            ? 'Allow camera access to detect your face with Google ML Kit.'
            : 'Camera permission is blocked. Enable it in Android Settings.'}
        </Text>
        <View style={styles.fallbackAction}>
          <AppButton
            label={canRequestPermission ? 'Allow Camera' : 'Open Settings'}
            onPress={handleRequestCameraPermission}
            loading={permissionRequesting}
            size="md"
            fullWidth={false}
          />
        </View>
      </View>
    );
  }

  if (!device) {
    return (
      <View style={styles.fallbackFrame}>
        <AlertCircle size={42} color={colors.error} />
        <Text style={styles.fallbackTitle}>No Front Camera Found</Text>
        <Text style={styles.fallbackSubtitle}>
          Connect a physical device or enable the front camera in your Android
          emulator AVD settings.
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.cameraContainer}>
      <MemoizedFaceCamera
        isActive={isActive}
        device={device}
        onFacesDetected={handleFacesDetected}
        onError={onError}
      />

      {/* L-bracket guide overlay */}
      <View pointerEvents="none" style={styles.overlay}>
        <View
          style={[
            styles.corner,
            styles.topLeft,
            snapshot.isReady && styles.cornerReady,
          ]}
        />
        <View
          style={[
            styles.corner,
            styles.topRight,
            snapshot.isReady && styles.cornerReady,
          ]}
        />
        <View
          style={[
            styles.corner,
            styles.bottomLeft,
            snapshot.isReady && styles.cornerReady,
          ]}
        />
        <View
          style={[
            styles.corner,
            styles.bottomRight,
            snapshot.isReady && styles.cornerReady,
          ]}
        />

        <View
          style={[
            styles.statusPill,
            snapshot.isReady ? styles.statusPillReady : styles.statusPillIdle,
          ]}
        >
          {snapshot.isReady ? (
            <CheckCircle2 size={15} color={colors.white} />
          ) : null}
          <Text style={styles.statusText}>{snapshot.statusMessage}</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  cameraContainer: {
    width: '100%',
    aspectRatio: 0.85,
    maxHeight: 380,
    borderRadius: radii.xl,
    overflow: 'hidden',
    backgroundColor: '#0F172A',
    borderWidth: 2,
    borderColor: colors.primaryBorder,
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'flex-end',
    alignItems: 'center',
    padding: spacing.lg,
  },
  corner: {
    position: 'absolute',
    width: 34,
    height: 34,
    borderColor: colors.primaryLight,
  },
  cornerReady: {
    borderColor: colors.success,
  },
  topLeft: {
    top: 20,
    left: 20,
    borderTopWidth: 4,
    borderLeftWidth: 4,
    borderTopLeftRadius: radii.sm,
  },
  topRight: {
    top: 20,
    right: 20,
    borderTopWidth: 4,
    borderRightWidth: 4,
    borderTopRightRadius: radii.sm,
  },
  bottomLeft: {
    bottom: 66,
    left: 20,
    borderBottomWidth: 4,
    borderLeftWidth: 4,
    borderBottomLeftRadius: radii.sm,
  },
  bottomRight: {
    bottom: 66,
    right: 20,
    borderBottomWidth: 4,
    borderRightWidth: 4,
    borderBottomRightRadius: radii.sm,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radii.full,
  },
  statusPillIdle: {
    backgroundColor: 'rgba(15, 23, 42, 0.72)',
  },
  statusPillReady: {
    backgroundColor: colors.success,
  },
  statusText: {
    ...typography.small,
    color: colors.white,
    fontWeight: '600',
    textAlign: 'center',
  },
  fallbackFrame: {
    width: '100%',
    minHeight: 280,
    borderRadius: radii.xl,
    backgroundColor: colors.primaryTint,
    borderWidth: 1,
    borderColor: colors.primaryBorder,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xxl,
  },
  fallbackTitle: {
    ...typography.heading,
    color: colors.textPrimary,
    marginTop: spacing.md,
    marginBottom: spacing.xs,
    textAlign: 'center',
  },
  fallbackSubtitle: {
    ...typography.caption,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
  },
  fallbackAction: {
    marginTop: spacing.lg,
  },
});
