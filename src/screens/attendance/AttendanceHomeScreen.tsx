import React, { useEffect, useMemo } from 'react';
import { StatusBar, StyleSheet, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import {
  BookOpen,
  Calendar,
  CalendarDays,
  CheckCircle2,
  Clock,
  Lock,
  MapPin,
  RefreshCw,
} from 'lucide-react-native';
import {
  AppButton,
  AppCard,
  AppHeader,
  ScreenContainer,
  StatusBadge,
} from '../../components';
import { colors, radii, spacing, typography } from '../../constants';
import { useAttendance, useAuth } from '../../hooks';
import type { AttendanceStackParamList, OpenAttendanceSession } from '../../types';
import { formatTime } from '../../utils';

type Props = NativeStackScreenProps<AttendanceStackParamList, 'AttendanceHome'>;

function todayKey(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

export function AttendanceHomeScreen({ navigation }: Props) {
  const { student } = useAuth();
  const { records, geofenceConfig, loadData, loading } = useAttendance();

  useEffect(() => {
    if (student?.studentId) {
      loadData(student.studentId);
    }
  }, [student?.studentId, loadData]);

  const openSessions: OpenAttendanceSession[] = useMemo(
    () => geofenceConfig.openSessions ?? [],
    [geofenceConfig.openSessions],
  );

  const todayRecord = useMemo(
    () => records.find(item => item.date === todayKey()) ?? null,
    [records],
  );

  const stats = useMemo(() => {
    const present = records.filter(r => r.status === 'present').length;
    const absent = records.filter(r => r.status === 'absent').length;
    const rate =
      records.length > 0 ? Math.round((present / records.length) * 100) : 0;
    return { present, absent, rate };
  }, [records]);

  const handleOpenSessionCheckIn = (session: OpenAttendanceSession) => {
    navigation.navigate('LocationVerification', {
      sessionId: session.sessionId,
      locationId: session.locationId,
      className: session.className,
      classCode: session.classCode,
      locationName: session.locationName,
      radiusMeters: session.radiusMeters,
      closesAt: session.closesAt,
    });
  };

  return (
    <ScreenContainer
      header={
        <AppHeader
          title="Attendance"
          subtitle="Class geolocation & timed windows"
        />
      }
    >
      <StatusBar barStyle="dark-content" backgroundColor={colors.white} />

      <AppCard style={styles.heroCard}>
        <View style={styles.heroTop}>
          <View>
            <Text style={styles.heroLabel}>Live Window Status</Text>
            <Text style={styles.heroTitle}>
              {openSessions.length > 0
                ? `${openSessions.length} Class${openSessions.length > 1 ? 'es' : ''} Open`
                : 'Attendance Closed'}
            </Text>
          </View>
          <View
            style={[
              styles.heroIconBox,
              openSessions.length > 0 && styles.heroIconPresent,
            ]}
          >
            {openSessions.length > 0 ? (
              <CheckCircle2 size={28} color={colors.white} />
            ) : (
              <Lock size={26} color={colors.primary} />
            )}
          </View>
        </View>

        <Text style={styles.heroMeta}>
          {openSessions.length > 0
            ? 'Select an open class below to verify your classroom GPS location and face scan.'
            : todayRecord?.checkInTime
              ? `Last marked today at ${formatTime(todayRecord.checkInTime)}. Attendance is currently closed until your admin opens the next window.`
              : 'Students can mark attendance only while an admin opens the attendance window for a class.'}
        </Text>

        <View style={styles.heroAction}>
          <AppButton
            label="Refresh Open Windows"
            variant={openSessions.length > 0 ? 'outline' : 'primary'}
            loading={loading}
            onPress={() => {
              if (student?.studentId) {
                loadData(student.studentId);
              }
            }}
            leftIcon={
              <RefreshCw
                size={16}
                color={openSessions.length > 0 ? colors.textPrimary : colors.white}
              />
            }
          />
        </View>
      </AppCard>

      {openSessions.length > 0 ? (
        <View style={styles.sessionList}>
          {openSessions.map(session => (
            <AppCard key={session.sessionId} style={styles.sessionCard}>
              <View style={styles.sessionHeader}>
                <View style={styles.sessionTitleWrap}>
                  <BookOpen size={16} color={colors.primary} />
                  <Text style={styles.sessionCode}>{session.classCode}</Text>
                </View>
                <StatusBadge
                  label={session.alreadyMarked ? 'Marked' : 'Open'}
                  tone={session.alreadyMarked ? 'success' : 'primary'}
                />
              </View>
              <Text style={styles.sessionName}>{session.className}</Text>
              <Text style={styles.sessionMeta}>
                {session.title}
              </Text>
              <View style={styles.sessionDetails}>
                <View style={styles.detailRow}>
                  <MapPin size={14} color={colors.textMuted} />
                  <Text style={styles.detailText}>
                    {session.locationName} ({session.radiusMeters}m radius)
                  </Text>
                </View>
                <View style={styles.detailRow}>
                  <Clock size={14} color={colors.textMuted} />
                  <Text style={styles.detailText}>
                    Closes at {formatTime(session.closesAt)} ({session.timezone})
                  </Text>
                </View>
              </View>
              <View style={styles.sessionButton}>
                <AppButton
                  label={
                    session.alreadyMarked
                      ? 'Already Marked Present'
                      : 'Mark Attendance'
                  }
                  disabled={session.alreadyMarked}
                  onPress={() => handleOpenSessionCheckIn(session)}
                  leftIcon={<MapPin size={16} color={colors.white} />}
                />
              </View>
            </AppCard>
          ))}
        </View>
      ) : null}

      <View style={styles.statsRow}>
        <AppCard style={styles.statCard}>
          <Text style={styles.statValue}>{stats.rate}%</Text>
          <Text style={styles.statLabel}>Rate</Text>
        </AppCard>
        <AppCard style={styles.statCard}>
          <Text style={[styles.statValue, styles.statSuccess]}>
            {stats.present}
          </Text>
          <Text style={styles.statLabel}>Present</Text>
        </AppCard>
        <AppCard style={styles.statCard}>
          <Text style={[styles.statValue, styles.statMuted]}>
            {stats.absent}
          </Text>
          <Text style={styles.statLabel}>Absent</Text>
        </AppCard>
      </View>

      <View style={styles.linksStack}>
        <AppButton
          label="Attendance History"
          variant="secondary"
          onPress={() => navigation.navigate('AttendanceHistory')}
          leftIcon={<CalendarDays size={18} color={colors.primary} />}
        />
        <AppButton
          label="Monthly Attendance Calendar"
          variant="outline"
          onPress={() => navigation.navigate('MonthlyCalendar')}
          leftIcon={<Calendar size={18} color={colors.textPrimary} />}
        />
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  heroCard: {
    padding: spacing.xl,
    marginBottom: spacing.lg,
  },
  heroTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
  },
  heroLabel: {
    ...typography.caption,
    color: colors.textMuted,
  },
  heroTitle: {
    ...typography.title,
    color: colors.textPrimary,
    marginTop: 2,
  },
  heroIconBox: {
    width: 54,
    height: 54,
    borderRadius: radii.full,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroIconPresent: {
    backgroundColor: colors.success,
  },
  heroMeta: {
    ...typography.caption,
    color: colors.textSecondary,
    lineHeight: 19,
  },
  heroAction: {
    marginTop: spacing.lg,
  },
  sessionList: {
    gap: spacing.md,
    marginBottom: spacing.lg,
  },
  sessionCard: {
    padding: spacing.lg,
    borderColor: colors.primaryBorder,
    backgroundColor: colors.primaryTint,
  },
  sessionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.xs,
  },
  sessionTitleWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  sessionCode: {
    ...typography.label,
    color: colors.primary,
  },
  sessionName: {
    ...typography.subheading,
    color: colors.textPrimary,
    fontWeight: '700',
  },
  sessionMeta: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: 2,
  },
  sessionDetails: {
    marginTop: spacing.md,
    gap: spacing.xs,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  detailText: {
    ...typography.small,
    color: colors.textSecondary,
  },
  sessionButton: {
    marginTop: spacing.md,
  },
  statsRow: {
    flexDirection: 'row',
    gap: spacing.md,
    marginBottom: spacing.lg,
  },
  statCard: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: spacing.lg,
  },
  statValue: {
    ...typography.title,
    color: colors.primary,
  },
  statSuccess: {
    color: colors.success,
  },
  statMuted: {
    color: colors.textSecondary,
  },
  statLabel: {
    ...typography.small,
    color: colors.textMuted,
    marginTop: 2,
  },
  linksStack: {
    gap: spacing.md,
  },
});
