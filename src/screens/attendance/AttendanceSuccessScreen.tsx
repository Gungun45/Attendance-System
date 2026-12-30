import React from 'react';
import { StatusBar, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { CalendarDays } from 'lucide-react-native';
import {
  AppButton,
  StatusBadge,
  SuccessBadge,
  WaveFooter,
} from '../../components';
import { colors, radii, spacing, typography } from '../../constants';
import { useAttendance } from '../../hooks';
import type { AttendanceStackParamList } from '../../types';
import { formatShortDate, formatTime } from '../../utils';

type Props = NativeStackScreenProps<
  AttendanceStackParamList,
  'AttendanceSuccess'
>;

/**
 * Matches the FaceSync Figma "Attendance Marked!" screen with green confetti
 * checkmark badge, light-blue date pill card, Done CTA, and skyline footer.
 */
export function AttendanceSuccessScreen({ navigation, route }: Props) {
  const { recordId } = route.params;
  const { records } = useAttendance();
  const record = records.find(item => item.id === recordId) ?? records[0];

  const timestampIso = record?.checkInTime ?? new Date().toISOString();

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <StatusBar barStyle="dark-content" backgroundColor={colors.white} />

      <View style={styles.content}>
        <SuccessBadge size={172} />

        <Text style={styles.title}>Attendance Marked!</Text>
        <Text style={styles.subtitle}>
          Successfully recorded at {formatTime(timestampIso)}
        </Text>

        <View style={styles.badgeWrap}>
          <StatusBadge
            label={
              record?.locationVerified
                ? 'Saved to Supabase • Location Verified'
                : 'Saved to Supabase • Location Optional'
            }
            tone="success"
          />
        </View>

        <View style={styles.dateCard}>
          <View style={styles.dateIconWrap}>
            <CalendarDays size={22} color={colors.primary} />
          </View>
          <View>
            <Text style={styles.dateLabel}>Today</Text>
            <Text style={styles.dateValue}>{formatShortDate(timestampIso)}</Text>
          </View>
        </View>

        <View style={styles.buttonWrap}>
          <AppButton
            label="Done"
            onPress={() => navigation.popToTop()}
            style={styles.doneButton}
          />
        </View>
      </View>

      <WaveFooter variant="skyline" height={110} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.white,
    justifyContent: 'space-between',
  },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xxl,
  },
  title: {
    ...typography.display,
    fontSize: 25,
    color: colors.textPrimary,
    marginTop: spacing.md,
    textAlign: 'center',
  },
  subtitle: {
    ...typography.body,
    color: colors.textSecondary,
    marginTop: spacing.xs,
    textAlign: 'center',
  },
  badgeWrap: {
    marginTop: spacing.md,
  },
  dateCard: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
    backgroundColor: colors.primarySoft,
    borderWidth: 1,
    borderColor: colors.primaryBorder,
    borderRadius: radii.lg,
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.xl,
    marginTop: spacing.xxl,
    marginBottom: spacing.xxl,
  },
  dateIconWrap: {
    width: 42,
    height: 42,
    borderRadius: radii.md,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dateLabel: {
    ...typography.small,
    color: colors.textMuted,
  },
  dateValue: {
    ...typography.subheading,
    color: colors.textPrimary,
  },
  buttonWrap: {
    width: '100%',
  },
  doneButton: {
    borderRadius: radii.md,
  },
});
