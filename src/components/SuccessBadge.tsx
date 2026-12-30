import React from 'react';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { colors } from '../constants';

export interface SuccessBadgeProps {
  size?: number;
}

/**
 * Green check badge with crisp confetti accents matching the Figma Attendance Marked screen.
 */
export function SuccessBadge({ size = 160 }: SuccessBadgeProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 180 180" fill="none">
      <Circle cx={90} cy={90} r={52} fill={colors.successSoft} />
      <Circle cx={90} cy={90} r={40} fill={colors.success} />
      <Path
        d="M72 91L84.5 103.5L110 77"
        stroke={colors.white}
        strokeWidth={7}
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Confetti dots & ribbons */}
      <Circle cx={34} cy={58} r={4} fill="#3B82F6" />
      <Circle cx={148} cy={62} r={4.5} fill="#F59E0B" />
      <Circle cx={42} cy={126} r={3.5} fill="#16A34A" />
      <Circle cx={142} cy={128} r={4} fill="#3B82F6" />
      <Rect
        x={58}
        y={28}
        width={10}
        height={5}
        rx={2.5}
        fill="#EF4444"
        transform="rotate(25 58 28)"
      />
      <Rect
        x={116}
        y={30}
        width={11}
        height={5}
        rx={2.5}
        fill="#3B82F6"
        transform="rotate(-22 116 30)"
      />
      <Rect
        x={152}
        y={94}
        width={9}
        height={4.5}
        rx={2.25}
        fill="#16A34A"
        transform="rotate(35 152 94)"
      />
      <Rect
        x={20}
        y={92}
        width={9}
        height={4.5}
        rx={2.25}
        fill="#F59E0B"
        transform="rotate(-30 20 92)"
      />
      <Path
        d="M84 22L89 15L94 22"
        stroke="#F59E0B"
        strokeWidth={3}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}
