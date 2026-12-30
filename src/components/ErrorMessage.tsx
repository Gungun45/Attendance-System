import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react-native';
import { colors, radii, spacing, typography } from '../constants';

export type MessageTone = 'error' | 'success' | 'info' | 'warning';

export interface ErrorMessageProps {
  message: string;
  tone?: MessageTone;
  onDismiss?: () => void;
}

export function ErrorMessage({
  message,
  tone = 'error',
  onDismiss,
}: ErrorMessageProps) {
  const iconColor = toneIconColors[tone];

  const renderIcon = () => {
    switch (tone) {
      case 'success':
        return <CheckCircle2 size={18} color={iconColor} />;
      case 'info':
        return <Info size={18} color={iconColor} />;
      case 'warning':
      case 'error':
      default:
        return <AlertCircle size={18} color={iconColor} />;
    }
  };

  return (
    <View
      style={[styles.container, toneContainerStyles[tone]]}
      accessibilityRole={tone === 'error' ? 'alert' : 'text'}
    >
      <View style={styles.icon}>{renderIcon()}</View>
      <Text style={[styles.text, toneTextStyles[tone]]}>{message}</Text>
      {onDismiss ? (
        <Pressable
          onPress={onDismiss}
          accessibilityRole="button"
          accessibilityLabel="Dismiss message"
          hitSlop={8}
          style={styles.dismiss}
        >
          <X size={16} color={iconColor} />
        </Pressable>
      ) : null}
    </View>
  );
}

const toneIconColors: Record<MessageTone, string> = {
  error: colors.error,
  success: colors.success,
  info: colors.info,
  warning: colors.warning,
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    borderWidth: 1,
    borderRadius: radii.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    marginBottom: spacing.lg,
  },
  icon: {
    marginRight: spacing.sm,
    marginTop: 1,
  },
  text: {
    flex: 1,
    ...typography.caption,
    lineHeight: 19,
  },
  dismiss: {
    marginLeft: spacing.sm,
    padding: 2,
  },
});

const toneContainerStyles = StyleSheet.create({
  error: {
    backgroundColor: colors.errorSoft,
    borderColor: colors.errorBorder,
  },
  success: {
    backgroundColor: colors.successSoft,
    borderColor: colors.successBorder,
  },
  info: {
    backgroundColor: colors.infoSoft,
    borderColor: colors.infoBorder,
  },
  warning: {
    backgroundColor: colors.warningSoft,
    borderColor: colors.warningBorder,
  },
});

const toneTextStyles = StyleSheet.create({
  error: {
    color: colors.error,
  },
  success: {
    color: colors.success,
  },
  info: {
    color: colors.info,
  },
  warning: {
    color: colors.warning,
  },
});
