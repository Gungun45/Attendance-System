import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';
import { colors } from '../constants';

export interface WaveFooterProps {
  variant?: 'wave' | 'campus' | 'skyline';
  height?: number;
}

/**
 * Clean decorative SVG bottom accent echoing the FaceSync Figma screens.
 */
export function WaveFooter({
  variant = 'wave',
  height = 110,
}: WaveFooterProps) {
  return (
    <View style={[styles.container, { height }]} pointerEvents="none">
      <Svg
        width="100%"
        height={height}
        viewBox="0 0 390 120"
        preserveAspectRatio="none"
      >
        {variant === 'campus' ? (
          <>
            <Path
              d="M0 44C70 12 135 66 218 36C290 10 340 24 390 48V120H0V44Z"
              fill={colors.waveLight}
            />
            <Path
              d="M0 64C84 40 165 86 250 56C315 34 358 46 390 66V120H0V64Z"
              fill={colors.waveMid}
            />
            {/* Minimalist campus building silhouettes */}
            <Rect x={24} y={70} width={58} height={50} rx={3} fill="#9FC2FA" />
            <Rect x={34} y={80} width={10} height={8} rx={1} fill="#DCE9FE" />
            <Rect x={50} y={80} width={10} height={8} rx={1} fill="#DCE9FE" />
            <Rect x={66} y={80} width={10} height={8} rx={1} fill="#DCE9FE" />
            <Rect x={34} y={96} width={10} height={8} rx={1} fill="#DCE9FE" />
            <Rect x={50} y={96} width={10} height={8} rx={1} fill="#DCE9FE" />
            <Rect x={66} y={96} width={10} height={8} rx={1} fill="#DCE9FE" />

            <Rect x={92} y={54} width={118} height={66} rx={4} fill="#82B0FA" />
            <Path d="M151 38L116 54H186L151 38Z" fill="#689DF7" />
            <Rect x={108} y={66} width={12} height={10} rx={1} fill="#EDF4FF" />
            <Rect x={128} y={66} width={12} height={10} rx={1} fill="#EDF4FF" />
            <Rect x={162} y={66} width={12} height={10} rx={1} fill="#EDF4FF" />
            <Rect x={182} y={66} width={12} height={10} rx={1} fill="#EDF4FF" />
            <Rect x={108} y={84} width={12} height={10} rx={1} fill="#EDF4FF" />
            <Rect x={128} y={84} width={12} height={10} rx={1} fill="#EDF4FF" />
            <Rect x={162} y={84} width={12} height={10} rx={1} fill="#EDF4FF" />
            <Rect x={182} y={84} width={12} height={10} rx={1} fill="#EDF4FF" />
            <Rect x={144} y={96} width={14} height={24} rx={2} fill="#EDF4FF" />

            <Rect x={222} y={68} width={68} height={52} rx={3} fill="#9FC2FA" />
            <Rect x={234} y={78} width={10} height={8} rx={1} fill="#EDF4FF" />
            <Rect x={251} y={78} width={10} height={8} rx={1} fill="#EDF4FF" />
            <Rect x={268} y={78} width={10} height={8} rx={1} fill="#EDF4FF" />
            <Rect x={234} y={94} width={10} height={8} rx={1} fill="#EDF4FF" />
            <Rect x={251} y={94} width={10} height={8} rx={1} fill="#EDF4FF" />
            <Rect x={268} y={94} width={10} height={8} rx={1} fill="#EDF4FF" />

            <Rect x={302} y={78} width={62} height={42} rx={3} fill="#B3D0FB" />
            <Rect x={314} y={88} width={10} height={8} rx={1} fill="#EDF4FF" />
            <Rect x={330} y={88} width={10} height={8} rx={1} fill="#EDF4FF" />
            <Rect x={346} y={88} width={10} height={8} rx={1} fill="#EDF4FF" />
          </>
        ) : variant === 'skyline' ? (
          <>
            <Rect x={0} y={94} width={390} height={26} fill="#EDF4FF" />
            <Rect x={14} y={68} width={28} height={52} rx={2} fill="#E1ECFD" />
            <Rect x={48} y={50} width={36} height={70} rx={2} fill="#D5E5FC" />
            <Rect x={92} y={74} width={30} height={46} rx={2} fill="#E5EFFD" />
            <Rect x={132} y={40} width={44} height={80} rx={2} fill="#D9E8FD" />
            <Rect x={186} y={62} width={38} height={58} rx={2} fill="#E4EEFD" />
            <Rect x={234} y={48} width={34} height={72} rx={2} fill="#D5E5FC" />
            <Rect x={276} y={66} width={42} height={54} rx={2} fill="#E1ECFD" />
            <Rect x={328} y={54} width={46} height={66} rx={2} fill="#D5E5FC" />
          </>
        ) : (
          <>
            <Path
              d="M0 32C92 84 196 -8 390 44V120H0V32Z"
              fill={colors.primarySoft}
            />
            <Path
              d="M0 68C110 34 245 102 390 58V120H0V68Z"
              fill={colors.waveLight}
            />
          </>
        )}
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    overflow: 'hidden',
  },
});
