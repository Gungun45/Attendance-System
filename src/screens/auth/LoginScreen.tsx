import React, { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Pressable,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Lock, Mail } from 'lucide-react-native';
import {
  AppButton,
  AppInput,
  AppLogo,
  ErrorMessage,
  ScreenContainer,
} from '../../components';
import { colors, radii, spacing, typography } from '../../constants';
import { useAuth } from '../../hooks';
import type { AuthStackParamList, FieldErrors, LoginRequest } from '../../types';
import { hasFieldErrors, validateLoginForm } from '../../utils';

type Props = NativeStackScreenProps<AuthStackParamList, 'Login'>;

export function LoginScreen({ navigation }: Props) {
  const { login, isLoading, error, fieldErrors, clearError } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [localErrors, setLocalErrors] = useState<
    FieldErrors<keyof LoginRequest>
  >({});

  const passwordRef = useRef<TextInput>(null);

  useEffect(() => {
    return () => {
      clearError();
    };
  }, [clearError]);

  const combinedErrors: FieldErrors<keyof LoginRequest> = {
    ...(fieldErrors as FieldErrors<keyof LoginRequest>),
    ...localErrors,
  };

  const handleEmailChange = (value: string) => {
    setEmail(value);
    if (localErrors.email) {
      setLocalErrors(prev => ({ ...prev, email: undefined }));
    }
    if (error) {
      clearError();
    }
  };

  const handlePasswordChange = (value: string) => {
    setPassword(value);
    if (localErrors.password) {
      setLocalErrors(prev => ({ ...prev, password: undefined }));
    }
    if (error) {
      clearError();
    }
  };

  const handleSubmit = async () => {
    const payload: LoginRequest = { email, password };
    const validationErrors = validateLoginForm(payload);
    setLocalErrors(validationErrors);
    if (hasFieldErrors(validationErrors)) {
      return;
    }

    const result = await login(payload);
    if (result.meta.requestStatus === 'rejected') {
      const message =
        typeof result.payload === 'object' &&
        result.payload !== null &&
        'message' in result.payload
          ? String(result.payload.message)
          : 'Unable to login. Please try again.';
      Alert.alert('Login Error', message);
    }
  };

  return (
    <ScreenContainer backgroundColor={colors.white}>
      <StatusBar barStyle="dark-content" backgroundColor={colors.white} />

      <View style={styles.brandSection}>
        <AppLogo size="md" />
        <Text style={styles.welcomeTitle}>Welcome Back!</Text>
        <Text style={styles.welcomeSubtitle}>Login to Continue</Text>
      </View>

      <View style={styles.formSection}>
        {error ? (
          <ErrorMessage message={error} tone="error" onDismiss={clearError} />
        ) : null}

        <AppInput
          label="Email Address"
          placeholder="student@university.edu"
          value={email}
          onChangeText={handleEmailChange}
          error={combinedErrors.email}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="email-address"
          textContentType="emailAddress"
          returnKeyType="next"
          onSubmitEditing={() => passwordRef.current?.focus()}
          leftIcon={<Mail size={18} color={colors.primary} />}
          required
        />

        <AppInput
          ref={passwordRef}
          label="Password"
          placeholder="Enter your password"
          value={password}
          onChangeText={handlePasswordChange}
          error={combinedErrors.password}
          isPassword
          autoCapitalize="none"
          autoCorrect={false}
          textContentType="password"
          returnKeyType="done"
          onSubmitEditing={handleSubmit}
          leftIcon={<Lock size={18} color={colors.primary} />}
          required
        />

        <Pressable
          onPress={() =>
            navigation.navigate('ForgotPassword', {
              initialEmail: email.trim() || undefined,
            })
          }
          accessibilityRole="button"
          accessibilityLabel="Forgot password"
          hitSlop={8}
          style={styles.forgotLink}
        >
          <Text style={styles.forgotLinkText}>Forgot Password?</Text>
        </Pressable>

        <AppButton
          label="Login"
          onPress={handleSubmit}
          loading={isLoading}
          style={styles.loginButton}
          testID="login-submit-button"
        />
      </View>

      <View style={styles.footerRow}>
        <Text style={styles.footerText}>Don&apos;t have an account? </Text>
        <Pressable
          onPress={() => navigation.navigate('Register')}
          accessibilityRole="button"
          accessibilityLabel="Register new student account"
          hitSlop={8}
        >
          <Text style={styles.footerLink}>Register</Text>
        </Pressable>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  brandSection: {
    alignItems: 'center',
    marginTop: spacing.xxxl,
    marginBottom: spacing.xxl,
  },
  welcomeTitle: {
    ...typography.title,
    color: colors.textPrimary,
    marginTop: spacing.lg,
  },
  welcomeSubtitle: {
    ...typography.body,
    color: colors.textMuted,
    marginTop: spacing.xs,
  },
  formSection: {
    marginBottom: spacing.xl,
  },
  forgotLink: {
    alignSelf: 'flex-end',
    marginTop: -spacing.sm,
    marginBottom: spacing.lg,
  },
  forgotLinkText: {
    ...typography.label,
    color: colors.primary,
  },
  loginButton: {
    borderRadius: radii.md,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.md,
    marginTop: 'auto',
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
