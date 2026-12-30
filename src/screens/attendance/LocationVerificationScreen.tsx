import React, { useState } from 'react';
import { Alert, StatusBar, StyleSheet, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { MapPin } from 'lucide-react-native';
import {
  AppButton,
  AppCard,
  AppHeader,
  ScreenContainer,
  StatusBadge,
} from '../../components';
import { colors, radii, spacing, typography } from '../../constants';
import { useAttendance, useAuth } from '../../hooks';
import { locationService, openAppSettings } from '../../services';
import type { AttendanceStackParamList } from '../../types';
import { AppError } from '../../utils';

type Props = NativeStackScreenProps<
  AttendanceStackParamList,
  'LocationVerification'
>;

export function LocationVerificationScreen({ navigation, route }: Props) {
  const params = route.params;
  const { student } = useAuth();
  const { geofenceConfig, verifyLocation, loading } = useAttendance();
  const [checkingGps, setCheckingGps] = useState(false);

  const displayCampus =
    params?.locationName ?? geofenceConfig.campusLabel;
  const displayRadius =
    params?.radiusMeters ?? geofenceConfig.permittedRadiusMeters;
  const displayDeadline = params?.closesAt
    ? new Date(params.closesAt).toLocaleTimeString('en-US', {
        hour: 'numeric',
        minute: '2-digit',
      })
    : geofenceConfig.deadlineTimeLocal;

  const handleVerifyLocation = async () => {
    if (!student) {
      Alert.alert('Session Error', 'Please sign in again.');
      return;
    }

    setCheckingGps(true);
    try {
      const gps = await locationService.requestAndFetchLocation();

      const action = await verifyLocation({
        studentId: student.studentId,
        latitude: gps.latitude,
        longitude: gps.longitude,
        locationId: params?.locationId ?? null,
      });

      if (action.meta.requestStatus === 'rejected') {
        Alert.alert(
          'Location Verification Failed',
          typeof action.payload === 'string'
            ? action.payload
            : 'Location verification failed.',
        );
        return;
      }

      if (
        action.payload &&
        typeof action.payload === 'object' &&
        'withinGeofence' in action.payload &&
        action.payload.withinGeofence
      ) {
        navigation.navigate('FaceVerification', {
          locationVerified: true,
          distanceLabel:
            action.payload.distanceMeters !== null
              ? `${action.payload.distanceMeters}m from ${action.payload.campusName ?? displayCampus}`
              : 'Within class geofence',
          latitude: gps.latitude,
          longitude: gps.longitude,
          sessionId: params?.sessionId,
          className: params?.className,
          classCode: params?.classCode,
        });
      }
    } catch (err) {
      const isBlocked =
        err instanceof AppError && err.code === 'PERMISSION_BLOCKED';
      const message =
        err instanceof Error
          ? err.message
          : 'Could not verify current GPS location.';
      Alert.alert(
        isBlocked ? 'Location Blocked' : 'Location Error',
        message,
        isBlocked
          ? [
              { text: 'Cancel', style: 'cancel' },
              { text: 'Open Settings', onPress: openAppSettings },
            ]
          : [{ text: 'OK' }],
      );
    } finally {
      setCheckingGps(false);
    }
  };

  return (
    <ScreenContainer
      header={
        <AppHeader
          title="Location Verification"
          subtitle="Step 1 of 2"
          onBack={() => navigation.goBack()}
        />
      }
    >
      <StatusBar barStyle="dark-content" backgroundColor={colors.white} />

      <AppCard style={styles.heroCard}>
        <View style={styles.iconRing}>
          <MapPin size={34} color={colors.primary} />
        </View>
        <Text style={styles.title}>Verify Campus Location</Text>
        <StatusBadge
          label={
            geofenceConfig.isConfigured
              ? 'Geofence Configured'
              : 'Admin Geofence Missing'
          }
          tone={geofenceConfig.isConfigured ? 'success' : 'error'}
        />
        <Text style={styles.description}>
          FaceSync checks your live GPS position against the admin-configured
          campus latitude, longitude, and permitted radius.
        </Text>
      </AppCard>

      <AppCard style={styles.infoCard}>
        {params?.className ? (
          <View style={styles.row}>
            <Text style={styles.label}>Class</Text>
            <Text style={styles.value}>
              {params.classCode ? `${params.classCode} — ` : ''}
              {params.className}
            </Text>
          </View>
        ) : null}
        <View style={styles.row}>
          <Text style={styles.label}>Classroom Location</Text>
          <Text style={styles.value}>{displayCampus}</Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.label}>Permitted Radius</Text>
          <Text style={styles.value}>{displayRadius} meters</Text>
        </View>
        <View style={styles.rowLast}>
          <Text style={styles.label}>Window Closes</Text>
          <Text style={styles.value}>{displayDeadline}</Text>
        </View>
      </AppCard>

      <View style={styles.actions}>
        <AppButton
          label="Verify My Location"
          onPress={handleVerifyLocation}
          loading={checkingGps || loading}
          leftIcon={<MapPin size={18} color={colors.white} />}
        />
        <AppButton
          label="Back"
          variant="ghost"
          size="md"
          onPress={() => navigation.goBack()}
        />
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  actions: {
    gap: spacing.md,
  },
  heroCard: {
    alignItems: 'center',
    padding: spacing.xxl,
    marginBottom: spacing.lg,
  },
  iconRing: {
    width: 74,
    height: 74,
    borderRadius: radii.full,
    backgroundColor: colors.primarySoft,
    borderWidth: 1,
    borderColor: colors.primaryBorder,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.lg,
  },
  title: {
    ...typography.title,
    color: colors.textPrimary,
    marginBottom: spacing.sm,
    textAlign: 'center',
  },
  description: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: spacing.md,
  },
  infoCard: {
    padding: spacing.xl,
    marginBottom: spacing.xl,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  rowLast: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  label: {
    ...typography.caption,
    color: colors.textMuted,
  },
  value: {
    ...typography.caption,
    color: colors.textPrimary,
    fontWeight: '600',
    flexShrink: 1,
    textAlign: 'right',
    marginLeft: spacing.md,
  },
});
