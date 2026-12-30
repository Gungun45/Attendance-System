import { Platform, ViewStyle } from 'react-native';

/**
 * FaceSync design tokens extracted from the approved Figma reference.
 * Crisp royal blue + soft ice-blue surfaces on a clean white/light-grey canvas.
 */
export const colors = {
  primary: '#1664E8',
  primaryDark: '#0F4EC0',
  primaryLight: '#3B82F6',
  primarySoft: '#EDF4FF',
  primaryTint: '#F4F8FF',
  primaryBorder: '#CFE0FC',

  white: '#FFFFFF',
  background: '#F6F8FC',
  surface: '#FFFFFF',
  surfaceAlt: '#F2F6FC',

  textPrimary: '#0F172A',
  textSecondary: '#475569',
  textMuted: '#6B7A90',
  textDisabled: '#94A3B8',
  textInverse: '#FFFFFF',

  border: '#E3EAF4',
  borderStrong: '#CBD7E8',
  divider: '#EEF2F8',

  success: '#16A34A',
  successSoft: '#ECFDF3',
  successBorder: '#BBF7D0',

  warning: '#B45309',
  warningSoft: '#FFFBEB',
  warningBorder: '#FDE68A',

  error: '#DC2626',
  errorSoft: '#FEF2F2',
  errorBorder: '#FECACA',

  info: '#1664E8',
  infoSoft: '#EDF4FF',
  infoBorder: '#CFE0FC',

  waveLight: '#DCE9FE',
  waveMid: '#C2D9FD',
  overlay: 'rgba(15, 23, 42, 0.45)',
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
} as const;

export const radii = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 22,
  full: 9999,
} as const;

export const typography = {
  display: {
    fontSize: 30,
    lineHeight: 36,
    fontWeight: '700' as const,
    letterSpacing: -0.4,
  },
  title: {
    fontSize: 22,
    lineHeight: 28,
    fontWeight: '700' as const,
    letterSpacing: -0.25,
  },
  heading: {
    fontSize: 18,
    lineHeight: 24,
    fontWeight: '700' as const,
  },
  subheading: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '600' as const,
  },
  body: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: '400' as const,
  },
  bodyMedium: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: '500' as const,
  },
  label: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '600' as const,
  },
  caption: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '400' as const,
  },
  small: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '500' as const,
  },
} as const;

export const shadows: Record<'card' | 'button' | 'modal', ViewStyle> = {
  card: Platform.select<ViewStyle>({
    ios: {
      shadowColor: '#163B7A',
      shadowOffset: { width: 0, height: 3 },
      shadowOpacity: 0.06,
      shadowRadius: 10,
    },
    android: {
      elevation: 2,
    },
    default: {},
  }),
  button: Platform.select<ViewStyle>({
    ios: {
      shadowColor: '#1664E8',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.22,
      shadowRadius: 8,
    },
    android: {
      elevation: 3,
    },
    default: {},
  }),
  modal: Platform.select<ViewStyle>({
    ios: {
      shadowColor: '#0F172A',
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.16,
      shadowRadius: 20,
    },
    android: {
      elevation: 8,
    },
    default: {},
  }),
};

export const theme = {
  colors,
  spacing,
  radii,
  typography,
  shadows,
} as const;
