import React, { useEffect, useMemo, useState } from 'react';
import {
  Modal,
  Pressable,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import {
  ArrowRight,
  Bell,
  BookOpen,
  CalendarCheck2,
  CheckCircle2,
  Clock,
  ScanFace,
  UserCircle,
  X,
} from 'lucide-react-native';
import {
  AppCard,
  EmptyState,
  ScreenContainer,
  StatusBadge,
} from '../../components';
import { colors, radii, shadows, spacing, typography } from '../../constants';
import { useAttendance, useAuth, useFace } from '../../hooks';
import { MOCK_UPCOMING_CLASSES } from '../../mockData';
import type { MainTabParamList } from '../../types';
import { formatShortDate, formatTime } from '../../utils';

type Props = BottomTabScreenProps<MainTabParamList, 'HomeTab'>;

function todayKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function HomeDashboardScreen({ navigation }: Props) {
  const { student } = useAuth();
  const { records, geofenceConfig, loadData } = useAttendance();
  const { history: faceHistory, loadHistory } = useFace();
  const [notifVisible, setNotifVisible] = useState(false);

  useEffect(() => {
    if (student?.studentId) {
      loadData(student.studentId);
      loadHistory(student.studentId);
    }
  }, [student?.studentId, loadData, loadHistory]);

  const firstName = student?.fullName.trim().split(/\s+/)[0] || 'Student';
  const todayRecord = useMemo(
    () => records.find(item => item.date === todayKey()) ?? null,
    [records],
  );

  const attendanceRate = useMemo(() => {
    if (records.length === 0) {
      return 0;
    }
    const presentCount = records.filter(r => r.status === 'present').length;
    return Math.round((presentCount / records.length) * 100);
  }, [records]);

  const recentFace = faceHistory[0] ?? null;

  const faceStatusLabel =
    student?.faceRegistrationStatus === 'registered'
      ? 'Registered'
      : student?.faceRegistrationStatus === 'pending_verification'
        ? 'Scan Saved'
        : 'Not Registered';

  return (
    <ScreenContainer backgroundColor={colors.background}>
      <StatusBar barStyle="dark-content" backgroundColor={colors.background} />

      {/* Header Row matching Figma */}
      <View style={styles.topRow}>
        <View style={styles.greetingCol}>
          <Text style={styles.greetingSmall}>Hello,</Text>
          <Text style={styles.greetingName} numberOfLines={1}>
            {firstName}
          </Text>
        </View>

        <Pressable
          onPress={() => setNotifVisible(true)}
          accessibilityRole="button"
          accessibilityLabel="Open notifications"
          style={({ pressed }) => [
            styles.bellButton,
            pressed && styles.bellButtonPressed,
          ]}
        >
          <Bell size={20} color={colors.textPrimary} />
          <View style={styles.bellDot} />
        </Pressable>
      </View>

      {/* Hero Blue Card matching Figma */}
      <Pressable
        onPress={() =>
          navigation.navigate('AttendanceTab', { screen: 'AttendanceHome' })
        }
        accessibilityRole="button"
        accessibilityLabel="View today's attendance details"
        style={({ pressed }) => [
          styles.heroCard,
          pressed && styles.heroCardPressed,
        ]}
      >
        <View style={styles.heroLeft}>
          <Text style={styles.heroEyebrow}>Today&apos;s Attendance</Text>
          <Text style={styles.heroValue}>{attendanceRate}%</Text>
          <Text style={styles.heroSubtext}>
            {todayRecord?.status === 'present'
              ? `Marked Present • ${todayRecord.checkInTime ? formatTime(todayRecord.checkInTime) : ''}`
              : `Not marked yet • Deadline ${geofenceConfig.deadlineTimeLocal}`}
          </Text>
          <View style={styles.heroLinkRow}>
            <Text style={styles.heroLinkText}>View Details</Text>
            <ArrowRight size={15} color={colors.white} />
          </View>
        </View>

        <View style={styles.heroIconRing}>
          {todayRecord?.status === 'present' ? (
            <CheckCircle2 size={34} color={colors.white} />
          ) : (
            <Clock size={34} color={colors.white} />
          )}
        </View>
      </Pressable>

      {/* Student summary strip */}
      <AppCard style={styles.summaryStrip}>
        <View style={styles.summaryLeft}>
          <Text style={styles.summaryName} numberOfLines={1}>
            {student?.studentId}
          </Text>
          <Text style={styles.summaryCourse} numberOfLines={1}>
            {student?.course} • {student?.department}
          </Text>
        </View>
        <StatusBadge
          label={`Face: ${faceStatusLabel}`}
          tone={
            student?.faceRegistrationStatus === 'registered'
              ? 'success'
              : 'warning'
          }
        />
      </AppCard>

      {/* Quick Actions matching Figma */}
      <Text style={styles.sectionTitle}>Quick Actions</Text>
      <View style={styles.quickRow}>
        <Pressable
          onPress={() =>
            navigation.navigate('FaceAnalyzerTab', {
              screen: 'FaceRegistration',
            })
          }
          accessibilityRole="button"
          accessibilityLabel="Open Face Analyzer scan"
          style={({ pressed }) => [
            styles.quickTile,
            pressed && styles.quickTilePressed,
          ]}
        >
          <View style={styles.quickIconWrap}>
            <ScanFace size={22} color={colors.primary} />
          </View>
          <Text style={styles.quickLabel}>Scan Face</Text>
        </Pressable>

        <Pressable
          onPress={() =>
            navigation.navigate('AttendanceTab', {
              screen: 'AttendanceHistory',
            })
          }
          accessibilityRole="button"
          accessibilityLabel="Open Attendance history"
          style={({ pressed }) => [
            styles.quickTile,
            pressed && styles.quickTilePressed,
          ]}
        >
          <View style={styles.quickIconWrap}>
            <CalendarCheck2 size={22} color={colors.primary} />
          </View>
          <Text style={styles.quickLabel}>History</Text>
        </Pressable>

        <Pressable
          onPress={() =>
            navigation.navigate('ProfileTab', { screen: 'ProfileHome' })
          }
          accessibilityRole="button"
          accessibilityLabel="Open student profile"
          style={({ pressed }) => [
            styles.quickTile,
            pressed && styles.quickTilePressed,
          ]}
        >
          <View style={styles.quickIconWrap}>
            <UserCircle size={22} color={colors.primary} />
          </View>
          <Text style={styles.quickLabel}>Profile</Text>
        </Pressable>
      </View>

      {/* Face Analyzer Card */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Recent Face Analysis</Text>
        <Pressable
          onPress={() =>
            navigation.navigate('FaceAnalyzerTab', {
              screen: 'AnalysisHistory',
            })
          }
          hitSlop={8}
          accessibilityRole="button"
        >
          <Text style={styles.viewAllText}>View All →</Text>
        </Pressable>
      </View>

      <AppCard
        onPress={() =>
          recentFace
            ? navigation.navigate('FaceAnalyzerTab', {
                screen: 'AnalysisDetails',
                params: { recordId: recentFace.id },
              })
            : navigation.navigate('FaceAnalyzerTab', {
                screen: 'FaceAnalyzerHome',
              })
        }
        style={styles.activityCard}
      >
        <View style={styles.activityIcon}>
          <ScanFace size={20} color={colors.primary} />
        </View>
        <View style={styles.activityBody}>
          <Text style={styles.activityTitle} numberOfLines={1}>
            {recentFace ? recentFace.summary : 'No face scans recorded yet'}
          </Text>
          <Text style={styles.activityMeta}>
            {recentFace
              ? formatShortDate(recentFace.analyzedAt)
              : 'Tap to open Face Analyzer'}
          </Text>
        </View>
      </AppCard>

      {/* Upcoming Classes matching Figma */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Upcoming Classes</Text>
        <Pressable
          onPress={() =>
            navigation.navigate('AttendanceTab', {
              screen: 'AttendanceHistory',
            })
          }
          hitSlop={8}
          accessibilityRole="button"
        >
          <Text style={styles.viewAllText}>Attendance →</Text>
        </Pressable>
      </View>

      {MOCK_UPCOMING_CLASSES.length === 0 ? (
        <AppCard style={styles.activityCard}>
          <View style={styles.activityIcon}>
            <BookOpen size={20} color={colors.primary} />
          </View>
          <View style={styles.activityBody}>
            <Text style={styles.activityTitle}>No classes synced yet</Text>
            <Text style={styles.activityMeta}>
              Connect your backend schedule API to load upcoming classes.
            </Text>
          </View>
        </AppCard>
      ) : (
        MOCK_UPCOMING_CLASSES.slice(0, 2).map(cls => (
          <AppCard
            key={cls.id}
            onPress={() =>
              navigation.navigate('AttendanceTab', { screen: 'AttendanceHome' })
            }
            style={styles.activityCard}
          >
            <View style={styles.activityIcon}>
              <BookOpen size={20} color={colors.primary} />
            </View>
            <View style={styles.activityBody}>
              <Text style={styles.activityTitle} numberOfLines={1}>
                {cls.subject}
              </Text>
              <Text style={styles.activityMeta}>
                {cls.timeRange} • {cls.roomLabel}
              </Text>
            </View>
          </AppCard>
        ))
      )}

      {/* Recent Attendance Activity */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Recent Attendance</Text>
        <Pressable
          onPress={() =>
            navigation.navigate('AttendanceTab', {
              screen: 'MonthlyCalendar',
            })
          }
          hitSlop={8}
          accessibilityRole="button"
        >
          <Text style={styles.viewAllText}>Calendar →</Text>
        </Pressable>
      </View>

      {records.length === 0 ? (
        <AppCard>
          <EmptyState
            title="No attendance logs yet"
            description="Your mock check-in history will appear here."
          />
        </AppCard>
      ) : (
        records.slice(0, 2).map(record => (
          <AppCard
            key={record.id}
            onPress={() =>
              navigation.navigate('AttendanceTab', {
                screen: 'AttendanceHistory',
              })
            }
            style={styles.activityCard}
          >
            <View
              style={[
                styles.statusCircle,
                record.status === 'present'
                  ? styles.statusPresent
                  : styles.statusAbsent,
              ]}
            >
              {record.status === 'present' ? (
                <CheckCircle2 size={18} color={colors.white} />
              ) : (
                <Clock size={18} color={colors.textMuted} />
              )}
            </View>
            <View style={styles.activityBody}>
              <Text style={styles.activityTitle}>
                {record.status === 'present' ? 'Present' : 'Absent'}
              </Text>
              <Text style={styles.activityMeta}>
                {record.checkInTime ? formatTime(record.checkInTime) : '—'} •{' '}
                {record.date}
              </Text>
            </View>
            <StatusBadge
              label={record.status === 'present' ? 'Present' : 'Absent'}
              tone={record.status === 'present' ? 'success' : 'neutral'}
            />
          </AppCard>
        ))
      )}

      {/* Notifications Sheet */}
      <Modal
        visible={notifVisible}
        animationType="fade"
        transparent
        onRequestClose={() => setNotifVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <AppCard style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Status & Alerts</Text>
              <Pressable
                onPress={() => setNotifVisible(false)}
                accessibilityRole="button"
                accessibilityLabel="Close alerts"
                hitSlop={8}
              >
                <X size={20} color={colors.textSecondary} />
              </Pressable>
            </View>
            <Text style={styles.modalItemTitle}>Supabase Connected</Text>
            <Text style={styles.modalItemText}>
              Student profiles, ML Kit face scan logs, and attendance records
              sync directly with Supabase. Campus GPS geofencing and server-side
              biometric embedding matching are still optional/pending.
            </Text>
            <View style={styles.modalDivider} />
            <Text style={styles.modalItemTitle}>Attendance Deadline</Text>
            <Text style={styles.modalItemText}>
              Configured mock deadline: {geofenceConfig.deadlineTimeLocal} local
              time.
            </Text>
          </AppCard>
        </View>
      </Modal>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.lg,
  },
  greetingCol: {
    flex: 1,
    marginRight: spacing.md,
  },
  greetingSmall: {
    ...typography.caption,
    color: colors.textMuted,
  },
  greetingName: {
    ...typography.title,
    color: colors.textPrimary,
    fontSize: 24,
  },
  bellButton: {
    width: 44,
    height: 44,
    borderRadius: radii.full,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.card,
  },
  bellButtonPressed: {
    backgroundColor: colors.primarySoft,
  },
  bellDot: {
    position: 'absolute',
    top: 10,
    right: 11,
    width: 8,
    height: 8,
    borderRadius: radii.full,
    backgroundColor: colors.primary,
  },
  heroCard: {
    backgroundColor: colors.primary,
    borderRadius: radii.xl,
    padding: spacing.xl,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
    ...shadows.button,
  },
  heroCardPressed: {
    backgroundColor: colors.primaryDark,
  },
  heroLeft: {
    flex: 1,
    marginRight: spacing.md,
  },
  heroEyebrow: {
    ...typography.caption,
    color: '#DCE9FE',
    fontWeight: '600',
  },
  heroValue: {
    fontSize: 38,
    lineHeight: 44,
    fontWeight: '800',
    color: colors.white,
    marginVertical: spacing.xs,
  },
  heroSubtext: {
    ...typography.small,
    color: '#E6F0FF',
    marginBottom: spacing.md,
  },
  heroLinkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  heroLinkText: {
    ...typography.label,
    color: colors.white,
    fontSize: 13,
  },
  heroIconRing: {
    width: 68,
    height: 68,
    borderRadius: radii.full,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  summaryStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.md,
    marginBottom: spacing.xl,
    gap: spacing.sm,
  },
  summaryLeft: {
    flex: 1,
  },
  summaryName: {
    ...typography.label,
    color: colors.textPrimary,
  },
  summaryCourse: {
    ...typography.small,
    color: colors.textMuted,
    marginTop: 2,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
    marginTop: spacing.sm,
  },
  sectionTitle: {
    ...typography.heading,
    color: colors.textPrimary,
    marginBottom: spacing.md,
  },
  viewAllText: {
    ...typography.small,
    color: colors.primary,
    fontWeight: '600',
    marginBottom: spacing.md,
  },
  quickRow: {
    flexDirection: 'row',
    gap: spacing.md,
    marginBottom: spacing.xl,
  },
  quickTile: {
    flex: 1,
    backgroundColor: colors.white,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: spacing.lg,
    alignItems: 'center',
    ...shadows.card,
  },
  quickTilePressed: {
    backgroundColor: colors.primarySoft,
  },
  quickIconWrap: {
    width: 44,
    height: 44,
    borderRadius: radii.md,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  quickLabel: {
    ...typography.small,
    color: colors.textPrimary,
    fontWeight: '600',
  },
  activityCard: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.md,
    paddingVertical: spacing.md,
  },
  activityIcon: {
    width: 42,
    height: 42,
    borderRadius: radii.md,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  activityBody: {
    flex: 1,
    marginRight: spacing.sm,
  },
  activityTitle: {
    ...typography.label,
    color: colors.textPrimary,
  },
  activityMeta: {
    ...typography.small,
    color: colors.textMuted,
    marginTop: 2,
  },
  statusCircle: {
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
  modalBackdrop: {
    flex: 1,
    backgroundColor: colors.overlay,
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
  },
  modalCard: {
    padding: spacing.xl,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.lg,
  },
  modalTitle: {
    ...typography.heading,
    color: colors.textPrimary,
  },
  modalItemTitle: {
    ...typography.label,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  modalItemText: {
    ...typography.caption,
    color: colors.textSecondary,
    lineHeight: 19,
  },
  modalDivider: {
    height: 1,
    backgroundColor: colors.divider,
    marginVertical: spacing.lg,
  },
});
