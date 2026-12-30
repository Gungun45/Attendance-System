import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import {
  Building2,
  CheckCircle2,
  GraduationCap,
  IdCard,
  Lock,
  Mail,
  MapPin,
  Phone,
  ScanFace,
  User,
} from 'lucide-react-native';
import {
  AppButton,
  AppCard,
  AppHeader,
  AppInput,
  AppSelect,
  ErrorMessage,
  ScreenContainer,
  StatusBadge,
} from '../../components';
import {
  COURSES_BY_DEPARTMENT,
  DEPARTMENTS,
  colors,
  spacing,
  typography,
} from '../../constants';
import { useAuth } from '../../hooks';
import { locationService, openAppSettings } from '../../services';
import type {
  AuthStackParamList,
  FieldErrors,
  RegisterRequest,
  RegistrationLocationSnapshot,
} from '../../types';
import { AppError, hasFieldErrors, validateRegisterForm } from '../../utils';

type Props = NativeStackScreenProps<AuthStackParamList, 'Register'>;

type FormFields = Omit<RegisterRequest, 'location' | 'faceScan'>;

const INITIAL_FORM: FormFields = {
  fullName: '',
  studentId: '',
  email: '',
  phoneNumber: '',
  department: '',
  course: '',
  password: '',
  confirmPassword: '',
};

export function RegisterScreen({ navigation }: Props) {
  const {
    register,
    isLoading,
    error,
    fieldErrors,
    clearError,
    pendingRegistrationFaceScan,
    setRegistrationFaceScan,
  } = useAuth();

  const [form, setForm] = useState<FormFields>(INITIAL_FORM);
  const [locationData, setLocationData] =
    useState<RegistrationLocationSnapshot | null>(null);
  const [locationLoading, setLocationLoading] = useState(false);
  const [localErrors, setLocalErrors] = useState<FieldErrors<keyof FormFields>>(
    {},
  );

  const scrollViewRef = useRef<ScrollView>(null);
  const securityCardYRef = useRef(0);
  const scrollTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const studentIdRef = useRef<TextInput>(null);
  const emailRef = useRef<TextInput>(null);
  const phoneRef = useRef<TextInput>(null);
  const passwordRef = useRef<TextInput>(null);
  const confirmPasswordRef = useRef<TextInput>(null);

  const scheduleScroll = (action: () => void) => {
    if (scrollTimerRef.current) {
      clearTimeout(scrollTimerRef.current);
    }
    scrollTimerRef.current = setTimeout(action, 260);
  };

  const scrollToSecurityCard = () => {
    scheduleScroll(() => {
      scrollViewRef.current?.scrollTo({
        y: Math.max(0, securityCardYRef.current - spacing.lg),
        animated: true,
      });
    });
  };

  const scrollToBottom = () => {
    scheduleScroll(() => {
      scrollViewRef.current?.scrollToEnd({ animated: true });
    });
  };

  useEffect(() => {
    return () => {
      if (scrollTimerRef.current) {
        clearTimeout(scrollTimerRef.current);
      }
      clearError();
      setRegistrationFaceScan(null);
    };
  }, [clearError, setRegistrationFaceScan]);

  const courseOptions = useMemo(() => {
    if (!form.department) {
      return [];
    }
    return COURSES_BY_DEPARTMENT[form.department] ?? [];
  }, [form.department]);

  const combinedErrors: FieldErrors<keyof FormFields> = {
    ...(fieldErrors as FieldErrors<keyof FormFields>),
    ...localErrors,
  };

  const updateField = <K extends keyof FormFields>(
    key: K,
    value: FormFields[K],
  ) => {
    setForm(prev => ({ ...prev, [key]: value }));
    if (localErrors[key]) {
      setLocalErrors(prev => ({ ...prev, [key]: undefined }));
    }
    if (error) {
      clearError();
    }
  };

  const handleDepartmentSelect = (department: string) => {
    const allowedCourses = COURSES_BY_DEPARTMENT[department] ?? [];
    const keepsCurrentCourse = allowedCourses.some(
      opt => opt.value === form.course,
    );
    setForm(prev => ({
      ...prev,
      department,
      course: keepsCurrentCourse ? prev.course : '',
    }));
    setLocalErrors(prev => ({
      ...prev,
      department: undefined,
      course: keepsCurrentCourse ? prev.course : undefined,
    }));
    if (error) {
      clearError();
    }
  };

  const handleAllowLocation = async () => {
    setLocationLoading(true);
    try {
      const snapshot = await locationService.requestAndFetchLocation();
      setLocationData(snapshot);
    } catch (err) {
      const isBlocked = err instanceof AppError && err.code === 'PERMISSION_BLOCKED';
      const message =
        err instanceof Error
          ? err.message
          : 'Could not verify location permission.';
      Alert.alert(
        isBlocked ? 'Location Blocked' : 'Location Required',
        message,
        isBlocked
          ? [
              { text: 'Cancel', style: 'cancel' },
              { text: 'Open Settings', onPress: openAppSettings },
            ]
          : [{ text: 'OK' }],
      );
    } finally {
      setLocationLoading(false);
    }
  };

  const handleSubmit = async () => {
    const payload: RegisterRequest = {
      ...form,
      location: locationData,
      faceScan: pendingRegistrationFaceScan,
    };

    const validationErrors = validateRegisterForm(payload);
    setLocalErrors(validationErrors);
    if (hasFieldErrors(validationErrors)) {
      Alert.alert(
        'Check Registration Fields',
        'Please fix the highlighted fields before creating your account.',
      );
      return;
    }

    const result = await register(payload);
    if (result.meta.requestStatus === 'rejected') {
      const payloadObj =
        typeof result.payload === 'object' && result.payload !== null
          ? (result.payload as { message?: string; code?: string })
          : undefined;
      const message =
        payloadObj?.message || 'Registration failed. Please try again.';

      if (payloadObj?.code === 'EMAIL_CONFIRMATION_REQUIRED') {
        Alert.alert('Account Saved in Supabase', message, [
          {
            text: 'Go to Login',
            onPress: () => navigation.goBack(),
          },
        ]);
        return;
      }

      Alert.alert('Registration Error', message);
    }
  };

  return (
    <ScreenContainer
      scrollViewRef={scrollViewRef}
      header={
        <AppHeader
          title="Create Account"
          subtitle="Register your FaceSync profile"
          onBack={() => navigation.goBack()}
        />
      }
    >
      <StatusBar barStyle="dark-content" backgroundColor={colors.white} />

      {error ? (
        <ErrorMessage message={error} tone="error" onDismiss={clearError} />
      ) : null}

      <AppCard style={styles.card}>
        <Text style={styles.sectionTitle}>Personal & Academic Details</Text>

        <AppInput
          label="Full Name"
          placeholder="Enter your full name"
          value={form.fullName}
          onChangeText={value => updateField('fullName', value)}
          error={combinedErrors.fullName}
          autoCapitalize="words"
          textContentType="name"
          returnKeyType="next"
          onSubmitEditing={() => studentIdRef.current?.focus()}
          leftIcon={<User size={18} color={colors.primary} />}
          required
        />

        <AppInput
          ref={studentIdRef}
          label="Student ID"
          placeholder="e.g. STU-2026-2045"
          value={form.studentId}
          onChangeText={value => updateField('studentId', value)}
          error={combinedErrors.studentId}
          autoCapitalize="characters"
          autoCorrect={false}
          returnKeyType="next"
          onSubmitEditing={() => emailRef.current?.focus()}
          leftIcon={<IdCard size={18} color={colors.primary} />}
          required
        />

        <AppInput
          ref={emailRef}
          label="Email Address"
          placeholder="student@university.edu"
          value={form.email}
          onChangeText={value => updateField('email', value)}
          error={combinedErrors.email}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="email-address"
          textContentType="emailAddress"
          returnKeyType="next"
          onSubmitEditing={() => phoneRef.current?.focus()}
          leftIcon={<Mail size={18} color={colors.primary} />}
          required
        />

        <AppInput
          ref={phoneRef}
          label="Phone Number"
          placeholder="+1 555 010 0000"
          value={form.phoneNumber}
          onChangeText={value => updateField('phoneNumber', value)}
          error={combinedErrors.phoneNumber}
          keyboardType="phone-pad"
          textContentType="telephoneNumber"
          returnKeyType="done"
          leftIcon={<Phone size={18} color={colors.primary} />}
          required
        />

        <AppSelect
          label="Department"
          placeholder="Select your department"
          value={form.department}
          options={DEPARTMENTS}
          onSelect={handleDepartmentSelect}
          error={combinedErrors.department}
          leftIcon={<Building2 size={18} color={colors.primary} />}
          required
        />

        <AppSelect
          label="Course"
          placeholder={
            form.department
              ? 'Select your course'
              : 'Select a department first'
          }
          value={form.course}
          options={courseOptions}
          onSelect={value => updateField('course', value)}
          error={combinedErrors.course}
          disabled={!form.department}
          leftIcon={<GraduationCap size={18} color={colors.primary} />}
          emptyTitle="No courses found"
          emptyDescription="Please select a department first to choose your course."
          required
        />
      </AppCard>

      {/* Optional Location Access */}
      <AppCard style={styles.card}>
        <View style={styles.cardHeaderRow}>
          <View style={styles.cardHeaderLeft}>
            <MapPin
              size={18}
              color={locationData ? colors.success : colors.primary}
            />
            <Text style={styles.cardTitle}>Location Access</Text>
          </View>
          <StatusBadge
            label={locationData ? 'Allowed' : 'Optional'}
            tone={locationData ? 'success' : 'neutral'}
          />
        </View>

        <Text style={styles.cardDescription}>
          {locationData
            ? `GPS verified: ${locationData.latitude.toFixed(5)}, ${locationData.longitude.toFixed(5)}${locationData.accuracyMeters !== null ? ` (±${locationData.accuracyMeters}m)` : ''}`
            : 'Optionally share your current GPS location during registration, or skip and enable it later.'}
        </Text>

        <View style={styles.faceButtonsRow}>
          <View style={styles.flexOne}>
            <AppButton
              label={locationData ? 'Refresh Location' : 'Allow Location'}
              variant={locationData ? 'secondary' : 'outline'}
              size="md"
              loading={locationLoading}
              onPress={handleAllowLocation}
              leftIcon={
                locationData ? (
                  <CheckCircle2 size={18} color={colors.primary} />
                ) : (
                  <MapPin size={18} color={colors.textPrimary} />
                )
              }
            />
          </View>
          {locationData ? (
            <AppButton
              label="Clear"
              variant="ghost"
              size="md"
              fullWidth={false}
              onPress={() => setLocationData(null)}
            />
          ) : null}
        </View>
      </AppCard>

      {/* Optional Face Scan */}
      <AppCard style={styles.card}>
        <View style={styles.cardHeaderRow}>
          <View style={styles.cardHeaderLeft}>
            <ScanFace
              size={18}
              color={
                pendingRegistrationFaceScan ? colors.success : colors.primary
              }
            />
            <Text style={styles.cardTitle}>Face Scan</Text>
          </View>
          <StatusBadge
            label={pendingRegistrationFaceScan ? 'Scanned' : 'Optional'}
            tone={pendingRegistrationFaceScan ? 'success' : 'neutral'}
          />
        </View>

        <Text style={styles.cardDescription}>
          {pendingRegistrationFaceScan
            ? 'Live face detected on device with Google ML Kit. You can rescan or proceed to create your account.'
            : 'Optionally scan your face now using your front camera and Google ML Kit, or skip and scan later.'}
        </Text>

        <View style={styles.faceButtonsRow}>
          <View style={styles.flexOne}>
            <AppButton
              label={pendingRegistrationFaceScan ? 'Rescan Face' : 'Scan Face'}
              variant="secondary"
              size="md"
              onPress={() => navigation.navigate('RegisterFaceScan')}
              leftIcon={<ScanFace size={18} color={colors.primary} />}
            />
          </View>
          {pendingRegistrationFaceScan ? (
            <AppButton
              label="Clear"
              variant="ghost"
              size="md"
              fullWidth={false}
              onPress={() => setRegistrationFaceScan(null)}
            />
          ) : null}
        </View>
      </AppCard>

      <View
        onLayout={event => {
          securityCardYRef.current = event.nativeEvent.layout.y;
        }}
      >
        <AppCard style={styles.card}>
          <Text style={styles.sectionTitle}>Account Security</Text>

          <AppInput
            ref={passwordRef}
            label="Password"
            placeholder="Create a password"
            value={form.password}
            onChangeText={value => updateField('password', value)}
            error={combinedErrors.password}
            helperText="Minimum 8 characters with at least one letter and one number."
            isPassword
            autoCapitalize="none"
            autoCorrect={false}
            textContentType="newPassword"
            returnKeyType="next"
            onFocus={scrollToSecurityCard}
            onSubmitEditing={() => confirmPasswordRef.current?.focus()}
            leftIcon={<Lock size={18} color={colors.primary} />}
            required
          />

          <AppInput
            ref={confirmPasswordRef}
            label="Confirm Password"
            placeholder="Re-enter your password"
            value={form.confirmPassword}
            onChangeText={value => updateField('confirmPassword', value)}
            error={combinedErrors.confirmPassword}
            isPassword
            autoCapitalize="none"
            autoCorrect={false}
            textContentType="newPassword"
            returnKeyType="done"
            onFocus={scrollToBottom}
            onSubmitEditing={handleSubmit}
            leftIcon={<Lock size={18} color={colors.primary} />}
            required
          />
        </AppCard>
      </View>

      <AppButton
        label="Create Student Account"
        onPress={handleSubmit}
        loading={isLoading}
        testID="register-submit-button"
      />

      <View style={styles.footerRow}>
        <Text style={styles.footerText}>Already registered? </Text>
        <Pressable
          onPress={() => navigation.goBack()}
          accessibilityRole="button"
          accessibilityLabel="Back to login"
          hitSlop={8}
        >
          <Text style={styles.footerLink}>Login</Text>
        </Pressable>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: spacing.xl,
    marginBottom: spacing.lg,
  },
  sectionTitle: {
    ...typography.subheading,
    color: colors.textPrimary,
    marginBottom: spacing.lg,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
  },
  cardHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  cardTitle: {
    ...typography.subheading,
    color: colors.textPrimary,
  },
  cardDescription: {
    ...typography.caption,
    color: colors.textSecondary,
    lineHeight: 19,
    marginBottom: spacing.md,
  },
  faceButtonsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  flexOne: {
    flex: 1,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.xl,
  },
  footerText: {
    ...typography.body,
    color: colors.textSecondary,
  },
  footerLink: {
    ...typography.label,
    color: colors.primary,
    fontSize: 15,
  },
});
