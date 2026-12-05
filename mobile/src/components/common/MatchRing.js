import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { borderRadius, colors, fonts, spacing, typography } from '../../utils/theme';

function matchTone(rate, eligible) {
  if (eligible) return { stroke: colors.successText, track: colors.successBg, text: colors.successText, bg: colors.successBg };
  if (rate >= 80) return { stroke: colors.accentWarmText, track: colors.accentWarm, text: colors.accentWarmText, bg: colors.accentWarm };
  return { stroke: colors.primary, track: colors.primaryBorder, text: colors.primary, bg: colors.primaryLight };
}

export function MatchRing({ rate = 0, eligible = false, size = 68, strokeWidth = 6 }) {
  const clamped = Math.max(0, Math.min(100, Number(rate) || 0));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - clamped / 100);
  const tone = matchTone(clamped, eligible);

  return <View accessible accessibilityLabel={`Skor kecocokan ${clamped.toFixed(0)} persen`}
    style={[styles.ringWrap, { width: size, height: size }]}>
    <Svg width={size} height={size}>
      <Circle cx={size / 2} cy={size / 2} r={radius} stroke={tone.track} strokeWidth={strokeWidth} fill={colors.surface} />
      <Circle cx={size / 2} cy={size / 2} r={radius} stroke={tone.stroke} strokeWidth={strokeWidth} fill="none"
        strokeDasharray={`${circumference} ${circumference}`} strokeDashoffset={offset}
        strokeLinecap="round" rotation="-90" origin={`${size / 2}, ${size / 2}`} />
    </Svg>
    <View style={styles.ringCenter}>
      <Text style={[styles.ringValue, { color: tone.text }]}>{Math.floor(clamped)}%</Text>
      <Text style={styles.ringLabel}>Cocok</Text>
    </View>
  </View>;
}

export function MatchBadge({ rate = 0, eligible = false }) {
  const clamped = Math.max(0, Math.min(100, Number(rate) || 0));
  const tone = matchTone(clamped, eligible);
  return <View style={[styles.badge, { backgroundColor: tone.bg }]}>
    <View style={[styles.dot, { backgroundColor: tone.stroke }]} />
    <Text style={[styles.badgeText, { color: tone.text }]}>{clamped.toFixed(0)}% cocok</Text>
  </View>;
}

const styles = StyleSheet.create({
  ringWrap: { alignItems: 'center', justifyContent: 'center' },
  ringCenter: { position: 'absolute', alignItems: 'center', justifyContent: 'center' },
  ringValue: { fontFamily: fonts.bold, fontSize: 16, lineHeight: 19, fontVariant: ['tabular-nums'] },
  ringLabel: { fontFamily: fonts.semiBold, fontSize: 10, color: colors.textMuted, lineHeight: 12 },
  badge: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingVertical: spacing.xs, paddingHorizontal: spacing.sm, borderRadius: borderRadius.full },
  dot: { width: 6, height: 6, borderRadius: 3 },
  badgeText: { ...typography.bodySmall, fontWeight: '700', fontVariant: ['tabular-nums'] },
});
