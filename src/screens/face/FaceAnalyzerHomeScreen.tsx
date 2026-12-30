import React, { useEffect } from 'react';
import { StatusBar, StyleSheet, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Camera, ChevronRight, History, ScanFace } from 'lucide-react-native';
import {
  AppButton,
  AppCard,
  AppHeader,
  EmptyState,
  ScreenContainer,
  StatusBadge,
} from '../../components';
import { colors, radii, spacing, typography } from '../../constants';
import { useAuth, useFace } from '../../hooks';
import type { FaceAnalyzerStackParamList } from '../../types';
import { formatShortDate } from '../../utils';

type Props = NativeStackScreenProps<
  FaceAnalyzerStackParamList,
  'FaceAnalyzerHome'
>;

export function FaceAnalyzerHomeScreen({ navigation }: Props) {
  const { student } = useAuth();
  const { history, loadHistory } = useFace();

  useEffect(() => {
    if (student?.studentId) {
      loadHistory(student.studentId);
    }
  }, [student?.studentId, loadHistory]);

  const status = student?.faceRegistrationStatus ?? 'not_registered';
  const statusLabel =
    status === 'registered'
      ? 'Registered'
      : status === 'pending_verification'
        ? 'Scan Saved'
        : 'Not Registered';

  return (
    <ScreenContainer
      header={
        <AppHeader
          title="Face Analyzer"
          subtitle="Live camera & Google ML Kit"
        />
      }
    >
      <StatusBar barStyle="dark-content" backgroundColor={colors.white} />

      <AppCard style={styles.heroCard}>
        <View style={styles.heroIcon}>
          <ScanFace size={32} color={colors.white} />
        </View>
        <View style={styles.heroCopy}>
          <Text style={styles.heroTitle}>Face Profile Status</Text>
          <StatusBadge
            label={statusLabel}
            tone={status === 'registered' ? 'success' : 'warning'}
          />
          <Text style={styles.heroNote}>
            Uses live front camera and Google ML Kit detection. No raw photos
            are stored in local storage.
          </Text>
        </View>
      </AppCard>

      <View style={styles.actionsStack}>
        <AppButton
          label={
            status === 'not_registered'
              ? 'Register Face'
              : 'Rescan Face'
          }
          onPress={() =>
            navigation.navigate('FaceRegistration', {
              mode: status === 'not_registered' ? 'register' : 'update',
            })
          }
          leftIcon={<Camera size={18} color={colors.white} />}
        />

        <AppButton
          label="Start Live Verification"
          variant="secondary"
          onPress={() =>
            navigation.navigate('FaceScanning', { purpose: 'verify' })
          }
          leftIcon={<ScanFace size={18} color={colors.primary} />}
        />
      </View>

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Recent Analysis History</Text>
        <AppButton
          label="View All"
          variant="ghost"
          size="md"
          fullWidth={false}
          onPress={() => navigation.navigate('AnalysisHistory')}
        />
      </View>

      {history.length === 0 ? (
        <AppCard>
          <EmptyState
            title="No face scans yet"
            description="Scan your face with the camera to record an analysis entry."
          />
        </AppCard>
      ) : (
        history.slice(0, 3).map(item => (
          <AppCard
            key={item.id}
            onPress={() =>
              navigation.navigate('AnalysisDetails', { recordId: item.id })
            }
            style={styles.logCard}
          >
            <View style={styles.logIcon}>
              <History size={18} color={colors.primary} />
            </View>
            <View style={styles.logCopy}>
              <Text style={styles.logTitle} numberOfLines={1}>
                {item.summary}
              </Text>
              <Text style={styles.logMeta}>
                {formatShortDate(item.analyzedAt)}
              </Text>
            </View>
            <ChevronRight size={18} color={colors.textMuted} />
          </AppCard>
        ))
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  heroCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: spacing.xl,
    marginBottom: spacing.xl,
    backgroundColor: colors.primaryTint,
    borderColor: colors.primaryBorder,
  },
  heroIcon: {
    width: 56,
    height: 56,
    borderRadius: radii.lg,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.lg,
  },
  heroCopy: {
    flex: 1,
    gap: spacing.xs,
  },
  heroTitle: {
    ...typography.heading,
    color: colors.textPrimary,
  },
  heroNote: {
    ...typography.small,
    color: colors.textSecondary,
    lineHeight: 18,
    marginTop: spacing.xs,
  },
  actionsStack: {
    gap: spacing.md,
    marginBottom: spacing.xxl,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
  },
  sectionTitle: {
    ...typography.heading,
    color: colors.textPrimary,
  },
  logCard: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.md,
    paddingVertical: spacing.md,
  },
  logIcon: {
    width: 38,
    height: 38,
    borderRadius: radii.md,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  logCopy: {
    flex: 1,
    marginRight: spacing.sm,
  },
  logTitle: {
    ...typography.label,
    color: colors.textPrimary,
  },
  logMeta: {
    ...typography.small,
    color: colors.textMuted,
    marginTop: 2,
  },
});
