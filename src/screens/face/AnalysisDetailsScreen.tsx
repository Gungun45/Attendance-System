import React from 'react';
import { StatusBar, StyleSheet, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import {
  AppCard,
  AppHeader,
  EmptyState,
  ErrorMessage,
  ScreenContainer,
  StatusBadge,
} from '../../components';
import { colors, spacing, typography } from '../../constants';
import { useFace } from '../../hooks';
import type { FaceAnalyzerStackParamList } from '../../types';
import { formatShortDate, formatTime } from '../../utils';

type Props = NativeStackScreenProps<
  FaceAnalyzerStackParamList,
  'AnalysisDetails'
>;

export function AnalysisDetailsScreen({ navigation, route }: Props) {
  const { recordId } = route.params;
  const { history } = useFace();
  const record = history.find(item => item.id === recordId);

  return (
    <ScreenContainer
      header={
        <AppHeader
          title="Analysis Details"
          onBack={() => navigation.goBack()}
        />
      }
    >
      <StatusBar barStyle="dark-content" backgroundColor={colors.white} />

      {!record ? (
        <AppCard>
          <EmptyState
            title="Record not found"
            description="This analysis log is no longer available in local storage."
            actionLabel="Go Back"
            onAction={() => navigation.goBack()}
          />
        </AppCard>
      ) : (
        <>
          <AppCard style={styles.card}>
            <StatusBadge
              label={
                record.status === 'verified'
                  ? 'Attendance Check'
                  : 'Scan Saved'
              }
              tone={record.status === 'verified' ? 'success' : 'primary'}
            />
            <Text style={styles.title}>{record.summary}</Text>
            <Text style={styles.notes}>{record.notes}</Text>
          </AppCard>

          <AppCard style={styles.card}>
            <View style={styles.row}>
              <Text style={styles.label}>Record ID</Text>
              <Text style={styles.value}>{record.id}</Text>
            </View>
            <View style={styles.row}>
              <Text style={styles.label}>Student ID</Text>
              <Text style={styles.value}>{record.studentId}</Text>
            </View>
            <View style={styles.row}>
              <Text style={styles.label}>Date</Text>
              <Text style={styles.value}>
                {formatShortDate(record.analyzedAt)}
              </Text>
            </View>
            <View style={styles.row}>
              <Text style={styles.label}>Time</Text>
              <Text style={styles.value}>{formatTime(record.analyzedAt)}</Text>
            </View>
            <View style={styles.row}>
              <Text style={styles.label}>Status Code</Text>
              <Text style={styles.value}>{record.status}</Text>
            </View>
            <View style={styles.row}>
              <Text style={styles.label}>Lighting</Text>
              <Text style={styles.value}>{record.lightingLabel}</Text>
            </View>
            <View style={styles.rowLast}>
              <Text style={styles.label}>Framing</Text>
              <Text style={styles.value}>{record.framingLabel}</Text>
            </View>
          </AppCard>

          <ErrorMessage
            tone="info"
            message="This record is stored in Supabase face_analysis_history as non-biometric metadata."
          />
        </>
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: spacing.xl,
    marginBottom: spacing.lg,
  },
  title: {
    ...typography.heading,
    color: colors.textPrimary,
    marginTop: spacing.md,
    marginBottom: spacing.sm,
  },
  notes: {
    ...typography.body,
    color: colors.textSecondary,
    lineHeight: 21,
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
