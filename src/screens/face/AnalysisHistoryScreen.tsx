import React, { useEffect } from 'react';
import { StatusBar, StyleSheet, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { CheckCircle2, ChevronRight, ScanFace } from 'lucide-react-native';
import {
  AppCard,
  AppHeader,
  EmptyState,
  ScreenContainer,
  StatusBadge,
} from '../../components';
import { colors, radii, spacing, typography } from '../../constants';
import { useAuth, useFace } from '../../hooks';
import type { FaceAnalyzerStackParamList } from '../../types';
import { formatShortDate, formatTime } from '../../utils';

type Props = NativeStackScreenProps<
  FaceAnalyzerStackParamList,
  'AnalysisHistory'
>;

export function AnalysisHistoryScreen({ navigation }: Props) {
  const { student } = useAuth();
  const { history, loadHistory } = useFace();

  useEffect(() => {
    if (student?.studentId) {
      loadHistory(student.studentId);
    }
  }, [student?.studentId, loadHistory]);

  return (
    <ScreenContainer
      header={
        <AppHeader
          title="Analysis History"
          subtitle="Supabase face analysis logs"
          onBack={() => navigation.goBack()}
        />
      }
    >
      <StatusBar barStyle="dark-content" backgroundColor={colors.white} />

      {history.length === 0 ? (
        <AppCard>
          <EmptyState
            title="No face analysis logs yet"
            description="Scan your face to save an analysis entry to Supabase."
            actionLabel="Open Face Registration"
            onAction={() => navigation.navigate('FaceRegistration')}
          />
        </AppCard>
      ) : (
        history.map(item => {
          const isAttendanceCheck = item.status === 'verified';
          return (
            <AppCard
              key={item.id}
              onPress={() =>
                navigation.navigate('AnalysisDetails', { recordId: item.id })
              }
              style={styles.card}
            >
              <View
                style={[
                  styles.iconBox,
                  isAttendanceCheck
                    ? styles.iconBoxSuccess
                    : styles.iconBoxPrimary,
                ]}
              >
                {isAttendanceCheck ? (
                  <CheckCircle2 size={20} color={colors.success} />
                ) : (
                  <ScanFace size={20} color={colors.primary} />
                )}
              </View>
              <View style={styles.body}>
                <Text style={styles.summary} numberOfLines={2}>
                  {item.summary}
                </Text>
                <Text style={styles.meta}>
                  {formatShortDate(item.analyzedAt)} •{' '}
                  {formatTime(item.analyzedAt)}
                </Text>
                <View style={styles.badgeWrap}>
                  <StatusBadge
                    label={
                      isAttendanceCheck ? 'Attendance Check' : 'Scan Saved'
                    }
                    tone={isAttendanceCheck ? 'success' : 'primary'}
                  />
                </View>
              </View>
              <ChevronRight size={18} color={colors.textMuted} />
            </AppCard>
          );
        })
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  iconBox: {
    width: 42,
    height: 42,
    borderRadius: radii.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  iconBoxPrimary: {
    backgroundColor: colors.primarySoft,
  },
  iconBoxSuccess: {
    backgroundColor: colors.successSoft,
  },
  body: {
    flex: 1,
    marginRight: spacing.sm,
  },
  summary: {
    ...typography.label,
    color: colors.textPrimary,
  },
  meta: {
    ...typography.small,
    color: colors.textMuted,
    marginTop: 2,
  },
  badgeWrap: {
    marginTop: spacing.xs,
  },
});
