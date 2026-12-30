import React, { useEffect, useState } from 'react';
import { Alert, StatusBar, StyleSheet, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { KeyRound, Mail } from 'lucide-react-native';
import {
  AppButton,
  AppCard,
  AppHeader,
  AppInput,
  ErrorMessage,
  ScreenContainer,
} from '../../components';
import { colors, radii, spacing, typography } from '../../constants';
import { useAuth } from '../../hooks';
import type {
  AuthStackParamList,
  FieldErrors,
  ForgotPasswordRequest,
} from '../../types';
import { hasFieldErrors, validateForgotPasswordForm } from '../../utils';

type Props = NativeStackScreenProps<AuthStackParamList, 'ForgotPassword'>;

export function ForgotPasswordScreen({ navigation, route }: Props) {
  const {
    forgotPassword,
    isLoading,
    error,
    fieldErrors,
    passwordResetMessage,
    clearError,
    clearResetMessage,
  } = useAuth();

  const [email, setEmail] = useState(route.params?.initialEmail ?? '');
  const [localErrors, setLocalErrors] = useState<
    FieldErrors<keyof ForgotPasswordRequest>
  >({});

  useEffect(() => {
    return () => {
      clearError();
      clearResetMessage();
    };
  }, [clearError, clearResetMessage]);

  const combinedErrors: FieldErrors<keyof ForgotPasswordRequest> = {
    ...(fieldErrors as FieldErrors<keyof ForgotPasswordRequest>),
    ...localErrors,
  };

  const handleEmailChange = (value: string) => {
    setEmail(value);
    if (localErrors.email) {
      setLocalErrors({});
    }
    if (error) {
      clearError();
    }
    if (passwordResetMessage) {
      clearResetMessage();
    }
  };

  const handleSubmit = async () => {
    const payload: ForgotPasswordRequest = { email };
    const validationErrors = validateForgotPasswordForm(payload);
    setLocalErrors(validationErrors);
    if (hasFieldErrors(validationErrors)) {
      return;
    }
    const result = await forgotPassword(payload);
    if (result.meta.requestStatus === 'rejected') {
      const message =
        typeof result.payload === 'object' &&
        result.payload !== null &&
        'message' in result.payload
          ? String(result.payload.message)
          : 'Could not request password reset.';
      Alert.alert('Password Reset Error', message);
    }
  };

  return (
    <ScreenContainer
      header={
        <AppHeader
          title="Forgot Password"
          onBack={() => navigation.goBack()}
        />
      }
    >
      <StatusBar barStyle="dark-content" backgroundColor={colors.white} />

      <AppCard style={styles.card}>
        <View style={styles.iconCircle}>
          <KeyRound size={28} color={colors.primary} />
        </View>

        <Text style={styles.title}>Reset your password</Text>
        <Text style={styles.description}>
          Enter your registered student email address to request a password
          reset link via Supabase Auth.
        </Text>

        {error ? (
          <ErrorMessage message={error} tone="error" onDismiss={clearError} />
        ) : null}

        {passwordResetMessage ? (
          <ErrorMessage
            message={passwordResetMessage}
            tone="success"
            onDismiss={clearResetMessage}
          />
        ) : null}

        <AppInput
          label="Registered Email"
          placeholder="student@university.edu"
          value={email}
          onChangeText={handleEmailChange}
          error={combinedErrors.email}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="email-address"
          textContentType="emailAddress"
          returnKeyType="done"
          onSubmitEditing={handleSubmit}
          leftIcon={<Mail size={18} color={colors.primary} />}
          required
        />

        <AppButton
          label="Request Reset Link"
          onPress={handleSubmit}
          loading={isLoading}
          testID="forgot-password-submit-button"
        />

        <View style={styles.secondaryAction}>
          <AppButton
            label="Back to Login"
            onPress={() => navigation.goBack()}
            variant="ghost"
            size="md"
          />
        </View>
      </AppCard>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: spacing.xl,
    marginTop: spacing.md,
  },
  iconCircle: {
    width: 56,
    height: 56,
    borderRadius: radii.full,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.lg,
  },
  title: {
    ...typography.title,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  description: {
    ...typography.body,
    color: colors.textSecondary,
    marginBottom: spacing.xl,
  },
  secondaryAction: {
    marginTop: spacing.sm,
  },
});
