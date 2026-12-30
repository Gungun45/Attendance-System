import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';
import { APP_INFO, colors, spacing, typography } from '../constants';

export interface AppLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showTagline?: boolean;
  tagline?: string;
}

/**
 * FaceSync brand mark matching the Figma reference:
 * Graduation cap perched above a clean rounded face-scan frame and smile arc.
 */
export function AppLogo({
  size = 'md',
  showTagline = false,
  tagline = APP_INFO.TAGLINE,
}: AppLogoProps) {
  const iconSize = size === 'lg' ? 88 : size === 'sm' ? 46 : 68;
  const wordmarkSize = size === 'lg' ? 32 : size === 'sm' ? 18 : 26;

  return (
    <View style={styles.container}>
      <Svg width={iconSize} height={iconSize} viewBox="0 0 96 96" fill="none">
        {/* Graduation Cap */}
        <Path
          d="M48 12L14 27L48 41L82 27L48 12Z"
          fill={colors.primary}
        />
        <Path
          d="M27 33V43C27 48.5 36.4 53 48 53C59.6 53 69 48.5 69 43V33L48 41L27 33Z"
          fill="#2B74F2"
        />
        <Path
          d="M80 28V44"
          stroke={colors.primary}
          strokeWidth={3.5}
          strokeLinecap="round"
        />
        <Rect x={77} y={42} width={6} height={9} rx={3} fill={colors.primary} />

        {/* Corner scan brackets */}
        <Path
          d="M24 52V48C24 44.686 26.686 42 30 42H34"
          stroke={colors.primary}
          strokeWidth={4}
          strokeLinecap="round"
        />
        <Path
          d="M72 52V48C72 44.686 69.314 42 66 42H62"
          stroke={colors.primary}
          strokeWidth={4}
          strokeLinecap="round"
        />
        <Path
          d="M24 70V76C24 79.314 26.686 82 30 82H36"
          stroke={colors.primary}
          strokeWidth={4}
          strokeLinecap="round"
        />
        <Path
          d="M72 70V76C72 79.314 69.314 82 66 82H60"
          stroke={colors.primary}
          strokeWidth={4}
          strokeLinecap="round"
        />

        {/* Minimal friendly face smile inside scan frame */}
        <Path
          d="M37 64C40.5 70.5 55.5 70.5 59 64"
          stroke="#4F93FF"
          strokeWidth={4.2}
          strokeLinecap="round"
        />
      </Svg>

      <Text style={[styles.wordmark, { fontSize: wordmarkSize }]}>
        <Text style={styles.wordmarkFace}>Face</Text>
        <Text style={styles.wordmarkSync}>Sync</Text>
      </Text>

      {showTagline ? <Text style={styles.tagline}>{tagline}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
  },
  wordmark: {
    fontWeight: '800',
    letterSpacing: -0.6,
    marginTop: spacing.xs,
  },
  wordmarkFace: {
    color: colors.primary,
  },
  wordmarkSync: {
    color: colors.textPrimary,
  },
  tagline: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: spacing.xs,
    textAlign: 'center',
    lineHeight: 19,
  },
});
