import React from 'react';
import Svg, { Circle, G, Line, Path } from 'react-native-svg';
import { colors } from '../constants';

export interface ScannerRingProps {
  size?: number;
  progress?: number;
}

/**
 * Concentric circular face scanner illustration matching the FaceSync Figma design.
 */
export function ScannerRing({ size = 220, progress = 0.68 }: ScannerRingProps) {
  const radius = 92;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - Math.max(0.05, Math.min(1, progress)));

  return (
    <Svg width={size} height={size} viewBox="0 0 220 220" fill="none">
      {/* Outer soft halo */}
      <Circle cx={110} cy={110} r={104} fill={colors.primarySoft} />
      <Circle
        cx={110}
        cy={110}
        r={radius}
        stroke={colors.waveMid}
        strokeWidth={8}
      />
      {/* Active progress arc */}
      <G rotation={-90} origin="110, 110">
        <Circle
          cx={110}
          cy={110}
          r={radius}
          stroke={colors.primary}
          strokeWidth={8}
          strokeLinecap="round"
          strokeDasharray={`${circumference} ${circumference}`}
          strokeDashoffset={strokeDashoffset}
        />
      </G>

      {/* Inner blue face disc */}
      <Circle cx={110} cy={110} r={72} fill="#5B9AF8" opacity={0.9} />
      <Circle cx={110} cy={110} r={62} fill="#76ADFA" opacity={0.65} />

      {/* Minimalist biometric wireframe face outline (illustrative placeholder) */}
      <Path
        d="M110 66C91 66 80 81 80 103C80 129 94 148 110 148C126 148 140 129 140 103C140 81 129 66 110 66Z"
        stroke={colors.white}
        strokeWidth={2}
        opacity={0.92}
      />
      {/* Guide grid lines */}
      <Line
        x1={84}
        y1={102}
        x2={136}
        y2={102}
        stroke={colors.white}
        strokeWidth={1.2}
        strokeDasharray="4 4"
        opacity={0.6}
      />
      <Line
        x1={110}
        y1={70}
        x2={110}
        y2={144}
        stroke={colors.white}
        strokeWidth={1.2}
        strokeDasharray="4 4"
        opacity={0.6}
      />
      <Circle cx={96} cy={98} r={2.5} fill={colors.white} />
      <Circle cx={124} cy={98} r={2.5} fill={colors.white} />
      <Path
        d="M100 122C104 128 116 128 120 122"
        stroke={colors.white}
        strokeWidth={2}
        strokeLinecap="round"
      />
    </Svg>
  );
}
