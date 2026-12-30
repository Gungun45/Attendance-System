import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, StatusBar, StyleSheet, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import {
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
} from 'lucide-react-native';
import {
  AppButton,
  AppCard,
  AppHeader,
  EmptyState,
  ScreenContainer,
} from '../../components';
import { colors, radii, spacing, typography } from '../../constants';
import { useAttendance, useAuth } from '../../hooks';
import type { AttendanceStackParamList } from '../../types';
import { formatTime } from '../../utils';

type Props = NativeStackScreenProps<
  AttendanceStackParamList,
  'AttendanceHistory'
>;

const WEEK_DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function dateToKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function relativeLabel(dateKey: string): string {
  const today = new Date();
  const todayK = dateToKey(today);
  if (dateKey === todayK) {
    return 'Today';
  }
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  if (dateKey === dateToKey(yesterday)) {
    return 'Yesterday';
  }
  const parsed = new Date(`${dateKey}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) {
    return dateKey;
  }
  return parsed.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

/**
 * Matches the FaceSync Figma "Attendance History" screen:
 * Month switcher, horizontal 7-day strip with blue selected pill,
 * and clean Present/Absent history rows.
 */
export function AttendanceHistoryScreen({ navigation }: Props) {
  const { student } = useAuth();
  const { records, loadData } = useAttendance();

  const [anchorDate, setAnchorDate] = useState(() => new Date());
  const [selectedKey, setSelectedKey] = useState(() => dateToKey(new Date()));

  useEffect(() => {
    if (student?.studentId) {
      loadData(student.studentId);
    }
  }, [student?.studentId, loadData]);

  const monthLabel = anchorDate.toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });

  const weekStrip = useMemo(() => {
    const start = new Date(anchorDate);
    start.setDate(anchorDate.getDate() - anchorDate.getDay());
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      return {
        key: dateToKey(d),
        dayName: WEEK_DAYS[i],
        dayNumber: d.getDate(),
      };
    });
  }, [anchorDate]);

  const shiftMonth = (delta: number) => {
    setAnchorDate(prev => {
      const next = new Date(prev);
      next.setMonth(prev.getMonth() + delta);
      return next;
    });
  };

  const monthPrefix = `${anchorDate.getFullYear()}-${String(anchorDate.getMonth() + 1).padStart(2, '0')}`;
  const filteredRecords = records.filter(r => r.date.startsWith(monthPrefix));

  return (
    <ScreenContainer
      header={
        <AppHeader
          title="Attendance History"
          onBack={() => navigation.goBack()}
          rightAction={
            <Pressable
              onPress={() => navigation.navigate('MonthlyCalendar')}
              accessibilityRole="button"
              accessibilityLabel="Open monthly calendar"
              hitSlop={8}
            >
              <Calendar size={20} color={colors.primary} />
            </Pressable>
          }
        />
      }
    >
      <StatusBar barStyle="dark-content" backgroundColor={colors.white} />

      <AppCard style={styles.calendarCard}>
        <View style={styles.monthRow}>
          <Pressable
            onPress={() => shiftMonth(-1)}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Previous month"
          >
            <ChevronLeft size={20} color={colors.textPrimary} />
          </Pressable>
          <Text style={styles.monthTitle}>{monthLabel}</Text>
          <Pressable
            onPress={() => shiftMonth(1)}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Next month"
          >
            <ChevronRight size={20} color={colors.textPrimary} />
          </Pressable>
        </View>

        <View style={styles.stripRow}>
          {weekStrip.map(item => {
            const isSelected = item.key === selectedKey;
            const dayRecord = records.find(r => r.date === item.key);
            return (
              <Pressable
                key={item.key}
                onPress={() => setSelectedKey(item.key)}
                style={styles.stripDay}
              >
                <Text style={styles.stripDayName}>{item.dayName}</Text>
                <View
                  style={[
                    styles.stripNumberWrap,
                    isSelected && styles.stripNumberSelected,
                  ]}
                >
                  <Text
                    style={[
                      styles.stripNumber,
                      isSelected && styles.stripNumberTextSelected,
                    ]}
                  >
                    {item.dayNumber}
                  </Text>
                </View>
                <View
                  style={[
                    styles.dot,
                    dayRecord?.status === 'present'
                      ? styles.dotPresent
                      : dayRecord?.status === 'absent'
                        ? styles.dotAbsent
                        : styles.dotHidden,
                  ]}
                />
              </Pressable>
            );
          })}
        </View>
      </AppCard>

      {filteredRecords.length === 0 ? (
        <AppCard>
          <EmptyState
            title={`No logs for ${monthLabel}`}
            description="Sample records appear in the current month."
            actionLabel="Open Full Calendar"
            onAction={() => navigation.navigate('MonthlyCalendar')}
          />
        </AppCard>
      ) : (
        filteredRecords.map(item => {
          const isPresent = item.status === 'present';
          return (
            <AppCard key={item.id} style={styles.recordCard}>
              <View
                style={[
                  styles.statusIcon,
                  isPresent ? styles.statusPresent : styles.statusAbsent,
                ]}
              >
                {isPresent ? (
                  <CheckCircle2 size={20} color={colors.white} />
                ) : (
                  <Clock size={20} color={colors.textMuted} />
                )}
              </View>
              <View style={styles.recordCopy}>
                <Text style={styles.recordStatus}>
                  {isPresent ? 'Present' : 'Absent'}
                </Text>
                <Text style={styles.recordTime}>
                  {item.checkInTime ? formatTime(item.checkInTime) : '—'}
                </Text>
              </View>
              <Text style={styles.recordDate}>{relativeLabel(item.date)}</Text>
            </AppCard>
          );
        })
      )}

      <View style={styles.footerBtn}>
        <AppButton
          label="View Monthly Calendar"
          variant="secondary"
          onPress={() => navigation.navigate('MonthlyCalendar')}
          leftIcon={<Calendar size={18} color={colors.primary} />}
        />
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  calendarCard: {
    padding: spacing.lg,
    marginBottom: spacing.xl,
  },
  monthRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.lg,
  },
  monthTitle: {
    ...typography.subheading,
    color: colors.textPrimary,
  },
  stripRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  stripDay: {
    alignItems: 'center',
    flex: 1,
  },
  stripDayName: {
    ...typography.small,
    color: colors.textMuted,
    marginBottom: spacing.xs,
  },
  stripNumberWrap: {
    width: 34,
    height: 34,
    borderRadius: radii.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stripNumberSelected: {
    backgroundColor: colors.primary,
  },
  stripNumber: {
    ...typography.label,
    color: colors.textPrimary,
  },
  stripNumberTextSelected: {
    color: colors.white,
  },
  dot: {
    width: 5,
    height: 5,
    borderRadius: radii.full,
    marginTop: 4,
  },
  dotPresent: { backgroundColor: colors.success },
  dotAbsent: { backgroundColor: colors.textDisabled },
  dotHidden: { backgroundColor: 'transparent' },
  recordCard: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.md,
    paddingVertical: spacing.md,
  },
  statusIcon: {
    width: 38,
    height: 38,
    borderRadius: radii.full,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  statusPresent: {
    backgroundColor: colors.success,
  },
  statusAbsent: {
    backgroundColor: colors.surfaceAlt,
    borderWidth: 1,
    borderColor: colors.border,
  },
  recordCopy: {
    flex: 1,
  },
  recordStatus: {
    ...typography.label,
    color: colors.textPrimary,
  },
  recordTime: {
    ...typography.small,
    color: colors.textMuted,
    marginTop: 2,
  },
  recordDate: {
    ...typography.small,
    color: colors.textSecondary,
    fontWeight: '600',
  },
  footerBtn: {
    marginTop: spacing.md,
  },
});
