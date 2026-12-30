import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors, radii, spacing, typography } from '../constants';

export type BadgeTone = 'primary' | 'success' | 'warning' | 'error' | 'neutral';

export interface StatusBadgeProps {
  label: string;
  tone?: BadgeTone;
}

export function StatusBadge({ label, tone = 'neutral' }: StatusBadgeProps) {
  return (
    <View style={[styles.badge, toneBg[tone]]}>
      <Text style={[styles.label, toneText[tone]]} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 3,
    borderRadius: radii.full,
    borderWidth: 1,
    alignSelf: 'flex-start',
  },
  label: {
    ...typography.small,
    fontWeight: '600',
  },
});

const toneBg = StyleSheet.create({
  primary: {
    backgroundColor: colors.primarySoft,
    borderColor: colors.primaryBorder,
  },
  success: {
    backgroundColor: colors.successSoft,
    borderColor: colors.successBorder,
  },
  warning: {
    backgroundColor: colors.warningSoft,
    borderColor: colors.warningBorder,
  },
  error: {
    backgroundColor: colors.errorSoft,
    borderColor: colors.errorBorder,
  },
  neutral: {
    backgroundColor: colors.surfaceAlt,
    borderColor: colors.border,
  },
});

const toneText = StyleSheet.create({
  primary: { color: colors.primary },
  success: { color: colors.success },
  warning: { color: colors.warning },
  error: { color: colors.error },
  neutral: { color: colors.textMuted },
});
