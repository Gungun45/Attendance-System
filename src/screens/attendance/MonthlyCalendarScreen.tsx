import React, { useMemo, useState } from 'react';
import { Pressable, StatusBar, StyleSheet, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import { AppCard, AppHeader, ScreenContainer } from '../../components';
import { colors, radii, spacing, typography } from '../../constants';
import { useAttendance } from '../../hooks';
import type { AttendanceStackParamList } from '../../types';

type Props = NativeStackScreenProps<
  AttendanceStackParamList,
  'MonthlyCalendar'
>;

const WEEK_LABELS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

export function MonthlyCalendarScreen({ navigation }: Props) {
  const { records } = useAttendance();
  const [cursor, setCursor] = useState(() => new Date());

  const year = cursor.getFullYear();
  const month = cursor.getMonth();
  const monthTitle = cursor.toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });

  const cells = useMemo(() => {
    const firstDayIndex = new Date(year, month, 1).getDay();
    const totalDays = new Date(year, month + 1, 0).getDate();
    const list: Array<{ day: number | null; key: string; status?: string }> = [];

    for (let i = 0; i < firstDayIndex; i += 1) {
      list.push({ day: null, key: `blank_${i}` });
    }
    for (let day = 1; day <= totalDays; day += 1) {
      const dateKey = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      const found = records.find(r => r.date === dateKey);
      list.push({ day, key: dateKey, status: found?.status });
    }
    return list;
  }, [year, month, records]);

  const monthRecords = records.filter(r =>
    r.date.startsWith(`${year}-${String(month + 1).padStart(2, '0')}`),
  );
  const presentCount = monthRecords.filter(r => r.status === 'present').length;
  const absentCount = monthRecords.filter(r => r.status === 'absent').length;

  return (
    <ScreenContainer
      header={
        <AppHeader
          title="Monthly Calendar"
          subtitle="Mock attendance overview"
          onBack={() => navigation.goBack()}
        />
      }
    >
      <StatusBar barStyle="dark-content" backgroundColor={colors.white} />

      <AppCard style={styles.calendarCard}>
        <View style={styles.monthHeader}>
          <Pressable
            onPress={() => setCursor(new Date(year, month - 1, 1))}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Previous month"
          >
            <ChevronLeft size={20} color={colors.textPrimary} />
          </Pressable>
          <Text style={styles.monthTitle}>{monthTitle}</Text>
          <Pressable
            onPress={() => setCursor(new Date(year, month + 1, 1))}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Next month"
          >
            <ChevronRight size={20} color={colors.textPrimary} />
          </Pressable>
        </View>

        <View style={styles.weekRow}>
          {WEEK_LABELS.map((label, idx) => (
            <Text key={`${label}_${idx}`} style={styles.weekLabel}>
              {label}
            </Text>
          ))}
        </View>

        <View style={styles.grid}>
          {cells.map(cell => (
            <View key={cell.key} style={styles.cell}>
              {cell.day !== null ? (
                <View
                  style={[
                    styles.dayBubble,
                    cell.status === 'present' && styles.bubblePresent,
                    cell.status === 'absent' && styles.bubbleAbsent,
                  ]}
                >
                  <Text
                    style={[
                      styles.dayText,
                      cell.status === 'present' && styles.dayTextInverse,
                      cell.status === 'absent' && styles.dayTextAbsent,
                    ]}
                  >
                    {cell.day}
                  </Text>
                </View>
              ) : null}
            </View>
          ))}
        </View>

        <View style={styles.legendRow}>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, styles.bubblePresent]} />
            <Text style={styles.legendText}>Present ({presentCount})</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, styles.bubbleAbsent]} />
            <Text style={styles.legendText}>Absent ({absentCount})</Text>
          </View>
        </View>
      </AppCard>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  calendarCard: {
    padding: spacing.lg,
  },
  monthHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.lg,
  },
  monthTitle: {
    ...typography.heading,
    color: colors.textPrimary,
  },
  weekRow: {
    flexDirection: 'row',
    marginBottom: spacing.sm,
  },
  weekLabel: {
    flex: 1,
    textAlign: 'center',
    ...typography.small,
    color: colors.textMuted,
    fontWeight: '600',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  cell: {
    width: '14.2857%',
    aspectRatio: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 3,
  },
  dayBubble: {
    width: 36,
    height: 36,
    borderRadius: radii.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bubblePresent: {
    backgroundColor: colors.success,
  },
  bubbleAbsent: {
    backgroundColor: colors.errorSoft,
    borderWidth: 1,
    borderColor: colors.errorBorder,
  },
  dayText: {
    ...typography.caption,
    color: colors.textPrimary,
    fontWeight: '600',
  },
  dayTextInverse: {
    color: colors.white,
  },
  dayTextAbsent: {
    color: colors.error,
  },
  legendRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: spacing.xl,
    marginTop: spacing.xl,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.divider,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  legendDot: {
    width: 12,
    height: 12,
    borderRadius: radii.full,
  },
  legendText: {
    ...typography.small,
    color: colors.textSecondary,
  },
});
