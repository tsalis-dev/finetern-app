import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { borderRadius, colors, spacing, typography } from '../../utils/theme';

function meterTone(score, target) {
  const met = target != null ? score >= target : score >= 80;
  if (met) return { fill: colors.successText, bg: colors.successBg, text: colors.successText };
  if (score >= 60) return { fill: colors.primary, bg: colors.primaryLight, text: colors.primary };
  return { fill: colors.accentWarmText, bg: colors.accentWarm, text: colors.accentWarmText };
}

export default function SkillMeter({ name, score = 0, target = null, subtitle = '', showDivider = false }) {
  const clamped = Math.max(0, Math.min(100, Math.round(Number(score) || 0)));
  const clampedTarget = target == null ? null : Math.max(0, Math.min(100, Math.round(Number(target) || 0)));
  const tone = meterTone(clamped, clampedTarget);

  return <View style={[styles.container, showDivider && styles.divider]}
    accessible accessibilityLabel={`${name}, nilai ${clamped} dari 100${clampedTarget != null ? `, minimum ${clampedTarget}` : ''}`}>
    <View style={styles.top}>
      <View style={styles.copy}>
        <Text style={styles.name}>{name}</Text>
        {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
      </View>
      <View style={[styles.badge, { backgroundColor: tone.bg }]}>
        <Text style={[styles.score, { color: tone.text }]}>{clamped}<Text style={styles.total}>/100</Text></Text>
      </View>
    </View>
    <View style={styles.track} accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: clamped }}>
      <View style={[styles.fill, { width: `${clamped}%`, backgroundColor: tone.fill }]} />
      {clampedTarget != null ? <View style={[styles.marker, { left: `${clampedTarget}%` }]} /> : null}
    </View>
  </View>;
}

const styles = StyleSheet.create({
  container: { gap: spacing.sm, paddingVertical: 12 },
  divider: { borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.border },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
  copy: { flex: 1, gap: 2 },
  name: { ...typography.control, color: colors.textPrimary },
  subtitle: typography.bodySmall,
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: borderRadius.full },
  score: { ...typography.bodySmall, fontWeight: '700', fontVariant: ['tabular-nums'] },
  total: { fontWeight: '400', opacity: 0.75 },
  track: { height: 8, borderRadius: borderRadius.full, backgroundColor: colors.surfaceElevated, overflow: 'visible', justifyContent: 'center' },
  fill: { height: '100%', borderRadius: borderRadius.full },
  marker: { position: 'absolute', width: 2.5, height: 12, marginLeft: -1, borderRadius: 2, backgroundColor: colors.textPrimary },
});
