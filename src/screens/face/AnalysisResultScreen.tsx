import React from 'react';
import { StatusBar, StyleSheet, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { CheckCircle2, ScanFace } from 'lucide-react-native';
import {
  AppButton,
  AppCard,
  AppHeader,
  ErrorMessage,
  ScreenContainer,
  StatusBadge,
} from '../../components';
import { colors, radii, spacing, typography } from '../../constants';
import { useFace } from '../../hooks';
import type { FaceAnalyzerStackParamList } from '../../types';
import { formatShortDate, formatTime } from '../../utils';

type Props = NativeStackScreenProps<
  FaceAnalyzerStackParamList,
  'AnalysisResult'
>;

export function AnalysisResultScreen({ navigation, route }: Props) {
  const { recordId, purpose } = route.params;
  const { history } = useFace();
  const record = history.find(item => item.id === recordId) ?? history[0];

  const isRegistration = purpose === 'register';
  const isVerifiedCheck = record?.status === 'verified';

  return (
    <ScreenContainer
      header={
        <AppHeader
          title="Analysis Result"
          onBack={() => navigation.navigate('FaceAnalyzerHome')}
        />
      }
    >
      <StatusBar barStyle="dark-content" backgroundColor={colors.white} />

      <AppCard style={styles.heroCard}>
        <View
          style={[
            styles.iconCircle,
            isVerifiedCheck ? styles.iconCircleSuccess : styles.iconCircleInfo,
          ]}
        >
          {isVerifiedCheck ? (
            <CheckCircle2 size={36} color={colors.success} />
          ) : (
            <ScanFace size={36} color={colors.primary} />
          )}
        </View>
        <Text style={styles.title}>
          {isRegistration
            ? 'Face Scan Saved'
            : isVerifiedCheck
              ? 'Face Check Passed'
              : 'Face Scan Recorded'}
        </Text>
        <StatusBadge
          label={
            isRegistration
              ? 'Saved in Supabase • Pending Approval'
              : 'Saved in Supabase'
          }
          tone={isVerifiedCheck ? 'success' : 'primary'}
        />
        <Text style={styles.body}>
          {record?.notes ??
            'Your live Google ML Kit face scan metadata has been saved to Supabase face_analysis_history. Server-side biometric embedding matching will be added later.'}
        </Text>
      </AppCard>

      {record ? (
        <AppCard style={styles.detailsCard}>
          <View style={styles.row}>
            <Text style={styles.label}>Record ID</Text>
            <Text style={styles.value} numberOfLines={1}>
              {record.id}
            </Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Recorded</Text>
            <Text style={styles.value}>
              {formatShortDate(record.analyzedAt)} •{' '}
              {formatTime(record.analyzedAt)}
            </Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Lighting Check</Text>
            <Text style={styles.value}>{record.lightingLabel}</Text>
          </View>
          <View style={styles.rowLast}>
            <Text style={styles.label}>Framing Check</Text>
            <Text style={styles.value}>{record.framingLabel}</Text>
          </View>
        </AppCard>
      ) : null}

      <ErrorMessage
        tone="info"
        message="Saved as non-biometric metadata in Supabase. Zero raw face images or biometric embeddings are stored in local app storage."
      />

      <View style={styles.actions}>
        {record ? (
          <AppButton
            label="View Full Details"
            onPress={() =>
              navigation.navigate('AnalysisDetails', { recordId: record.id })
            }
          />
        ) : null}
        <AppButton
          label="Open Analysis History"
          variant="secondary"
          onPress={() => navigation.navigate('AnalysisHistory')}
        />
        <AppButton
          label="Back to Face Analyzer"
          variant="ghost"
          size="md"
          onPress={() => navigation.navigate('FaceAnalyzerHome')}
        />
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  heroCard: {
    alignItems: 'center',
    padding: spacing.xxl,
    marginBottom: spacing.lg,
  },
  iconCircle: {
    width: 72,
    height: 72,
    borderRadius: radii.full,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.lg,
  },
  iconCircleInfo: {
    backgroundColor: colors.primarySoft,
  },
  iconCircleSuccess: {
    backgroundColor: colors.successSoft,
  },
  title: {
    ...typography.title,
    color: colors.textPrimary,
    marginBottom: spacing.sm,
    textAlign: 'center',
  },
  body: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: spacing.md,
  },
  detailsCard: {
    padding: spacing.xl,
    marginBottom: spacing.lg,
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
  actions: {
    gap: spacing.md,
  },
});
