import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Defs, Ellipse, LinearGradient, RadialGradient, Rect, Stop } from 'react-native-svg';
import { colors } from '../../utils/theme';

export default function AmbientHeaderWash({ height = 220 }) {
  return <View pointerEvents="none" accessible={false} style={[styles.wrap, { height }]}>
    <Svg width="100%" height={height} viewBox="0 0 390 220" preserveAspectRatio="none">
      <Defs>
        <LinearGradient id="fineternWashTop" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0%" stopColor="#F1D9DF" stopOpacity="0.82" />
          <Stop offset="52%" stopColor="#F6E8DD" stopOpacity="0.45" />
          <Stop offset="100%" stopColor={colors.background} stopOpacity="0" />
        </LinearGradient>
        <RadialGradient id="fineternWashWarmGlow" cx="82%" cy="18%" rx="55%" ry="60%">
          <Stop offset="0%" stopColor="#F3DCC2" stopOpacity="0.55" />
          <Stop offset="100%" stopColor={colors.background} stopOpacity="0" />
        </RadialGradient>
      </Defs>
      <Rect x="0" y="0" width="390" height="220" fill="url(#fineternWashTop)" />
      <Ellipse cx="320" cy="40" rx="190" ry="120" fill="url(#fineternWashWarmGlow)" />
    </Svg>
  </View>;
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    overflow: 'hidden',
  },
});
