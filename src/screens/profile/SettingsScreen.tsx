import React, { useState } from 'react';
import {
  Alert,
  Modal,
  Pressable,
  StatusBar,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import type { CompositeScreenProps } from '@react-navigation/native';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import {
  Bell,
  ChevronRight,
  Info,
  LogOut,
  MapPin,
  Moon,
  ScanFace,
  X,
} from 'lucide-react-native';
import {
  AppCard,
  AppHeader,
  AppLogo,
  ScreenContainer,
  WaveFooter,
} from '../../components';
import { APP_INFO, colors, spacing, typography } from '../../constants';
import { useAuth, useSettings } from '../../hooks';
import type { MainTabParamList, ProfileStackParamList } from '../../types';

type Props = CompositeScreenProps<
  NativeStackScreenProps<ProfileStackParamList, 'Settings'>,
  BottomTabScreenProps<MainTabParamList>
>;

/**
 * Matches the FaceSync Figma "Settings" screen with persisted toggles,
 * About modal, Logout action, and subtle FaceSync wave footer.
 */
export function SettingsScreen({ navigation }: Props) {
  const { logout } = useAuth();
  const {
    notificationsEnabled,
    locationAccessEnabled,
    toggleNotifications,
    toggleLocationAccess,
  } = useSettings();
  const [aboutVisible, setAboutVisible] = useState(false);

  const handleLogout = () => {
    Alert.alert('Logout', 'Are you sure you want to sign out of FaceSync?', [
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
    <View style={styles.root}>
      <ScreenContainer
        backgroundColor={colors.white}
        header={
          <AppHeader title="Settings" onBack={() => navigation.goBack()} />
        }
        contentStyle={styles.content}
      >
        <StatusBar barStyle="dark-content" backgroundColor={colors.white} />

        <AppCard padded={false} style={styles.card}>
          <Pressable
            onPress={() =>
              navigation.navigate('FaceAnalyzerTab', {
                screen: 'FaceRegistration',
              })
            }
            style={({ pressed }) => [
              styles.row,
              pressed && styles.rowPressed,
            ]}
          >
            <ScanFace size={20} color={colors.textPrimary} />
            <Text style={styles.rowLabel}>Face Registration</Text>
            <ChevronRight size={18} color={colors.textMuted} />
          </Pressable>

          <View style={styles.divider} />

          <View style={styles.row}>
            <Bell size={20} color={colors.textPrimary} />
            <Text style={styles.rowLabel}>Notifications</Text>
            <Switch
              value={notificationsEnabled}
              onValueChange={value => {
                toggleNotifications(value);
              }}
              trackColor={{ false: colors.borderStrong, true: colors.primary }}
              thumbColor={colors.white}
            />
          </View>

          <View style={styles.divider} />

          <View style={styles.row}>
            <MapPin size={20} color={colors.textPrimary} />
            <Text style={styles.rowLabel}>Location Access</Text>
            <Switch
              value={locationAccessEnabled}
              onValueChange={value => {
                toggleLocationAccess(value);
              }}
              trackColor={{ false: colors.borderStrong, true: colors.primary }}
              thumbColor={colors.white}
            />
          </View>

          <View style={styles.divider} />

          <View style={styles.row}>
            <Moon size={20} color={colors.textPrimary} />
            <Text style={styles.rowLabel}>Theme</Text>
            <Text style={styles.rowValue}>Light</Text>
          </View>

          <View style={styles.divider} />

          <Pressable
            onPress={() => setAboutVisible(true)}
            style={({ pressed }) => [
              styles.row,
              pressed && styles.rowPressed,
            ]}
          >
            <Info size={20} color={colors.textPrimary} />
            <Text style={styles.rowLabel}>About App</Text>
            <ChevronRight size={18} color={colors.textMuted} />
          </Pressable>

          <View style={styles.divider} />

          <Pressable
            onPress={handleLogout}
            style={({ pressed }) => [
              styles.row,
              pressed && styles.rowPressed,
            ]}
          >
            <LogOut size={20} color={colors.error} />
            <Text style={[styles.rowLabel, styles.logoutText]}>Logout</Text>
          </Pressable>
        </AppCard>

        <View style={styles.brandFooter}>
          <AppLogo size="sm" showTagline tagline={APP_INFO.FOOTER_TAGLINE} />
        </View>
      </ScreenContainer>

      <WaveFooter variant="wave" height={90} />

      <Modal
        visible={aboutVisible}
        animationType="fade"
        transparent
        onRequestClose={() => setAboutVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <AppCard style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>About {APP_INFO.NAME}</Text>
              <Pressable
                onPress={() => setAboutVisible(false)}
                accessibilityRole="button"
                accessibilityLabel="Close about dialog"
                hitSlop={8}
              >
                <X size={20} color={colors.textSecondary} />
              </Pressable>
            </View>
            <Text style={styles.modalText}>
              Version {APP_INFO.VERSION} • {APP_INFO.TAGLINE}
            </Text>
            <Text style={styles.modalSub}>
              Connected to Supabase with live Google ML Kit camera face
              detection. Server-side biometric embeddings and campus GPS
              geofencing can be enabled later.
            </Text>
          </AppCard>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.white,
  },
  content: {
    justifyContent: 'space-between',
  },
  card: {
    marginTop: spacing.xs,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.lg,
    gap: spacing.md,
  },
  rowPressed: {
    backgroundColor: colors.primaryTint,
  },
  rowLabel: {
    ...typography.bodyMedium,
    color: colors.textPrimary,
    flex: 1,
  },
  rowValue: {
    ...typography.caption,
    color: colors.textMuted,
    fontWeight: '600',
  },
  logoutText: {
    color: colors.error,
    fontWeight: '600',
  },
  divider: {
    height: 1,
    backgroundColor: colors.divider,
    marginHorizontal: spacing.lg,
  },
  brandFooter: {
    alignItems: 'center',
    paddingTop: spacing.xxxl,
    paddingBottom: spacing.sm,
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
    ...typography.label,
    color: colors.textPrimary,
    marginBottom: spacing.sm,
  },
  modalSub: {
    ...typography.caption,
    color: colors.textSecondary,
    lineHeight: 20,
  },
});
