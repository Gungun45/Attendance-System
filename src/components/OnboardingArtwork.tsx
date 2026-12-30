import React from 'react';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { colors } from '../constants';

export type OnboardingSlideKey = 'face' | 'location' | 'history';

export interface OnboardingArtworkProps {
  variant: OnboardingSlideKey;
  size?: number;
}

/**
 * Clean vector illustrations matching the FaceSync onboarding card style.
 */
export function OnboardingArtwork({
  variant,
  size = 240,
}: OnboardingArtworkProps) {
  return (
    <Svg width={size} height={size * 0.9} viewBox="0 0 260 220" fill="none">
      {/* Soft circular backdrop */}
      <Circle cx={130} cy={112} r={88} fill={colors.primarySoft} />
      <Circle cx={68} cy={156} r={22} fill={colors.waveLight} opacity={0.8} />
      <Circle cx={204} cy={62} r={16} fill={colors.waveLight} opacity={0.7} />

      {variant === 'face' ? (
        <>
          {/* Student silhouette */}
          <Rect x={76} y={134} width={68} height={62} rx={26} fill={colors.primary} />
          <Path d="M126 134L142 152L134 188H106V134H126Z" fill="#2A74F0" />
          <Circle cx={112} cy={88} r={26} fill="#F9C9B6" />
          <Path
            d="M86 86C86 68 99 58 116 58C131 58 140 69 138 82C132 76 122 73 108 75C98 76 91 81 86 86Z"
            fill="#1E293B"
          />
          {/* Phone held in hand */}
          <Rect x={144} y={118} width={28} height={46} rx={6} fill="#0F172A" />
          <Rect x={148} y={124} width={20} height={32} rx={3} fill="#93C5FD" />
          {/* Scan frame brackets */}
          <Path
            d="M82 64V56C82 52.686 84.686 50 88 50H96"
            stroke={colors.primary}
            strokeWidth={3.5}
            strokeLinecap="round"
          />
          <Path
            d="M142 64V56C142 52.686 139.314 50 136 50H128"
            stroke={colors.primary}
            strokeWidth={3.5}
            strokeLinecap="round"
          />
          <Path
            d="M82 108V116C82 119.314 84.686 122 88 122H96"
            stroke={colors.primary}
            strokeWidth={3.5}
            strokeLinecap="round"
          />
          <Path
            d="M142 108V116C142 119.314 139.314 122 136 122H128"
            stroke={colors.primary}
            strokeWidth={3.5}
            strokeLinecap="round"
          />
          {/* Green verified badge */}
          <Circle cx={194} cy={104} r={20} fill={colors.success} />
          <Path
            d="M185 104L191.5 110.5L204 97"
            stroke={colors.white}
            strokeWidth={4}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      ) : variant === 'location' ? (
        <>
          {/* Geofence rings */}
          <Circle
            cx={130}
            cy={142}
            r={66}
            fill="#DCE9FE"
            opacity={0.7}
          />
          <Circle
            cx={130}
            cy={142}
            r={44}
            fill="#C2D9FD"
            opacity={0.85}
          />
          <Circle cx={130} cy={142} r={22} fill={colors.white} />
          {/* Map pin */}
          <Path
            d="M130 46C106.8 46 88 64.8 88 88C88 119 130 152 130 152C130 152 172 119 172 88C172 64.8 153.2 46 130 46Z"
            fill={colors.primary}
          />
          <Circle cx={130} cy={88} r={16} fill={colors.white} />
          <Circle cx={130} cy={88} r={7} fill={colors.primary} />
          {/* Small shield badge */}
          <Circle cx={188} cy={66} r={18} fill={colors.success} />
          <Path
            d="M180 66L185.5 71.5L196.5 60.5"
            stroke={colors.white}
            strokeWidth={3.5}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      ) : (
        <>
          {/* Calendar card */}
          <Rect x={60} y={56} width={140} height={118} rx={16} fill={colors.white} />
          <Rect x={60} y={56} width={140} height={32} rx={16} fill={colors.primary} />
          <Rect x={60} y={72} width={140} height={16} fill={colors.primary} />
          <Rect x={86} y={46} width={10} height={22} rx={5} fill="#0F4EC0" />
          <Rect x={164} y={46} width={10} height={22} rx={5} fill="#0F4EC0" />
          {/* Calendar rows */}
          <Rect x={78} y={104} width={24} height={18} rx={5} fill={colors.successSoft} />
          <Rect x={118} y={104} width={24} height={18} rx={5} fill={colors.primarySoft} />
          <Rect x={158} y={104} width={24} height={18} rx={5} fill={colors.successSoft} />
          <Rect x={78} y={136} width={24} height={18} rx={5} fill={colors.primarySoft} />
          <Rect x={118} y={136} width={24} height={18} rx={5} fill={colors.success} />
          <Rect x={158} y={136} width={24} height={18} rx={5} fill={colors.waveLight} />
          {/* Badge */}
          <Circle cx={196} cy={156} r={20} fill={colors.success} />
          <Path
            d="M187 156L193 162L206 149"
            stroke={colors.white}
            strokeWidth={4}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      )}
    </Svg>
  );
}
