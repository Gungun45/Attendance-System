import React, { useState } from 'react';
import {
  Alert,
  Modal,
  Pressable,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import {
  Building2,
  ChevronRight,
  HelpCircle,
  IdCard,
  LogOut,
  Mail,
  Pencil,
  Phone,
  ScanFace,
  Settings,
  X,
} from 'lucide-react-native';
import {
  AppButton,
  AppCard,
  AppHeader,
  ScreenContainer,
  StatusBadge,
} from '../../components';
import { colors, radii, spacing, typography } from '../../constants';
import { useAuth } from '../../hooks';
import type { ProfileStackParamList } from '../../types';
import { getInitials } from '../../utils';

type Props = NativeStackScreenProps<ProfileStackParamList, 'ProfileHome'>;

/**
 * Matches the FaceSync Figma "My Profile" screen:
 * Centered circular avatar, student name/course, light-blue info card,
 * action rows (Edit Profile, Settings, Help & Support), and Logout.
 */
export function ProfileScreen({ navigation }: Props) {
  const { student, isLoading, logout } = useAuth();
  const [helpVisible, setHelpVisible] = useState(false);

  if (!student) {
    return null;
  }

  const faceLabel =
    student.faceRegistrationStatus === 'registered'
      ? 'Registered'
      : student.faceRegistrationStatus === 'pending_verification'
        ? 'Scan Saved'
        : 'Not Registered';

  const handleLogout = () => {
    Alert.alert('Logout', 'Are you sure you want to logout from FaceSync?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Logout',
        style: 'destructive',
        onPress: () => {
          logout();
        },
      },
    ]);
  };

  return (
    <ScreenContainer
      backgroundColor={colors.white}
      header={
        <AppHeader
          title="My Profile"
          rightAction={
            <Pressable
              onPress={() => navigation.navigate('Settings')}
              accessibilityRole="button"
              accessibilityLabel="Open settings"
              hitSlop={8}
            >
              <Settings size={21} color={colors.textPrimary} />
            </Pressable>
          }
        />
      }
    >
      <StatusBar barStyle="dark-content" backgroundColor={colors.white} />

      <View style={styles.avatarSection}>
        <View style={styles.avatarRing}>
          <View style={styles.avatarCircle}>
            <Text style={styles.avatarText}>
              {getInitials(student.fullName)}
            </Text>
          </View>
        </View>
        <Text style={styles.name}>{student.fullName}</Text>
        <Text style={styles.course}>{student.course}</Text>
      </View>

      {/* Light-blue details card matching Figma */}
      <AppCard style={styles.detailsCard}>
        <View style={styles.detailRow}>
          <IdCard size={18} color={colors.primary} />
          <Text style={styles.detailLabel}>Student ID</Text>
          <Text style={styles.detailValue}>{student.studentId}</Text>
        </View>
        <View style={styles.detailRow}>
          <Building2 size={18} color={colors.primary} />
          <Text style={styles.detailLabel}>Department</Text>
          <Text style={styles.detailValue}>{student.department}</Text>
        </View>
        <View style={styles.detailRow}>
          <Mail size={18} color={colors.primary} />
          <Text style={styles.detailLabel}>Email</Text>
          <Text style={styles.detailValue} numberOfLines={1}>
            {student.email}
          </Text>
        </View>
        <View style={styles.detailRow}>
          <Phone size={18} color={colors.primary} />
          <Text style={styles.detailLabel}>Phone</Text>
          <Text style={styles.detailValue}>{student.phoneNumber}</Text>
        </View>
        <View style={styles.detailRowLast}>
          <ScanFace size={18} color={colors.primary} />
          <Text style={styles.detailLabel}>Face Status</Text>
          <StatusBadge
            label={faceLabel}
            tone={
              student.faceRegistrationStatus === 'registered'
                ? 'success'
                : 'warning'
            }
          />
        </View>
      </AppCard>

      {/* Menu rows */}
      <AppCard padded={false} style={styles.menuCard}>
        <Pressable
          onPress={() => navigation.navigate('EditProfile')}
          style={({ pressed }) => [
            styles.menuRow,
            pressed && styles.menuRowPressed,
          ]}
        >
          <Pencil size={18} color={colors.primary} />
          <Text style={styles.menuLabel}>Edit Profile</Text>
          <ChevronRight size={18} color={colors.textMuted} />
        </Pressable>

        <View style={styles.menuDivider} />

        <Pressable
          onPress={() => navigation.navigate('Settings')}
          style={({ pressed }) => [
            styles.menuRow,
            pressed && styles.menuRowPressed,
          ]}
        >
          <Settings size={18} color={colors.primary} />
          <Text style={styles.menuLabel}>Settings</Text>
          <ChevronRight size={18} color={colors.textMuted} />
        </Pressable>

        <View style={styles.menuDivider} />

        <Pressable
          onPress={() => setHelpVisible(true)}
          style={({ pressed }) => [
            styles.menuRow,
            pressed && styles.menuRowPressed,
          ]}
        >
          <HelpCircle size={18} color={colors.primary} />
          <Text style={styles.menuLabel}>Help & Support</Text>
          <ChevronRight size={18} color={colors.textMuted} />
        </Pressable>
      </AppCard>

      <AppButton
        label="Logout"
        variant="danger"
        onPress={handleLogout}
        loading={isLoading}
        leftIcon={<LogOut size={18} color={colors.white} />}
      />

      <Modal
        visible={helpVisible}
        animationType="fade"
        transparent
        onRequestClose={() => setHelpVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <AppCard style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Help & Support</Text>
              <Pressable
                onPress={() => setHelpVisible(false)}
                accessibilityRole="button"
                accessibilityLabel="Close help dialog"
                hitSlop={8}
              >
                <X size={20} color={colors.textSecondary} />
              </Pressable>
            </View>
            <Text style={styles.modalText}>
              FaceSync saves your profile, face scan metadata, and attendance
              records directly in Supabase. Contact your campus administrator
              once campus GPS geofence rules and biometric embedding matching
              are enabled.
            </Text>
          </AppCard>
        </View>
      </Modal>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  avatarSection: {
    alignItems: 'center',
    marginTop: spacing.sm,
    marginBottom: spacing.xl,
  },
  avatarRing: {
    width: 102,
    height: 102,
    borderRadius: radii.full,
    backgroundColor: colors.primarySoft,
    borderWidth: 2,
    borderColor: colors.primaryBorder,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  avatarCircle: {
    width: 86,
    height: 86,
    borderRadius: radii.full,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 30,
    fontWeight: '700',
    color: colors.white,
  },
  name: {
    ...typography.title,
    color: colors.textPrimary,
  },
  course: {
    ...typography.caption,
    color: colors.textMuted,
    marginTop: 2,
  },
  detailsCard: {
    backgroundColor: colors.primaryTint,
    borderColor: colors.primaryBorder,
    padding: spacing.lg,
    marginBottom: spacing.lg,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  detailRowLast: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  detailLabel: {
    ...typography.caption,
    color: colors.textMuted,
    width: 92,
  },
  detailValue: {
    ...typography.caption,
    color: colors.textPrimary,
    fontWeight: '600',
    flex: 1,
    textAlign: 'right',
  },
  menuCard: {
    marginBottom: spacing.xl,
    overflow: 'hidden',
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.lg,
    gap: spacing.md,
  },
  menuRowPressed: {
    backgroundColor: colors.primaryTint,
  },
  menuLabel: {
    ...typography.bodyMedium,
    color: colors.textPrimary,
    flex: 1,
  },
  menuDivider: {
    height: 1,
    backgroundColor: colors.divider,
    marginHorizontal: spacing.lg,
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
    marginBottom: spacing.md,
  },
  modalTitle: {
    ...typography.heading,
    color: colors.textPrimary,
  },
  modalText: {
    ...typography.body,
    color: colors.textSecondary,
    lineHeight: 21,
  },
});
