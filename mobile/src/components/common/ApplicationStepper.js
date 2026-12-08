import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import AppIcon from './AppIcon';
import { borderRadius, colors, fonts, spacing } from '../../utils/theme';

export function getApplicationSteps(status) {
  if (status === 'withdrawn') {
    return {
      summary: 'Tahap lamaran: Ditarik oleh siswa',
      steps: [
        { key: 'submitted', label: 'Terkirim', state: 'done', tone: 'muted' },
        { key: 'withdrawn', label: 'Ditarik', state: 'current', tone: 'muted' },
      ],
    };
  }
  const finalLabel = status === 'accepted' ? 'Diterima' : status === 'rejected' ? 'Ditolak' : 'Keputusan';
  const finalTone = status === 'accepted' ? 'success' : status === 'rejected' ? 'danger' : 'primary';

  if (status === 'accepted' || status === 'rejected') {
    return {
      summary: `Tahap lamaran: ${finalLabel} (langkah 3 dari 3)`,
      steps: [
        { key: 'submitted', label: 'Terkirim', state: 'done', tone: finalTone },
        { key: 'reviewed', label: 'Diproses', state: 'done', tone: finalTone },
        { key: 'result', label: finalLabel, state: 'current', tone: finalTone },
      ],
    };
  }
  if (status === 'reviewed') {
    return {
      summary: 'Tahap lamaran: Diproses industri (langkah 2 dari 3)',
      steps: [
        { key: 'submitted', label: 'Terkirim', state: 'done', tone: 'primary' },
        { key: 'reviewed', label: 'Diproses', state: 'current', tone: 'primary' },
        { key: 'result', label: finalLabel, state: 'upcoming', tone: 'primary' },
      ],
    };
  }
  return {
    summary: 'Tahap lamaran: Terkirim, menunggu seleksi (langkah 1 dari 3)',
    steps: [
      { key: 'submitted', label: 'Terkirim', state: 'current', tone: 'primary' },
      { key: 'reviewed', label: 'Diproses', state: 'upcoming', tone: 'primary' },
      { key: 'result', label: finalLabel, state: 'upcoming', tone: 'primary' },
    ],
  };
}

const toneColors = {
  primary: { solid: colors.primary, soft: colors.primaryBorder, text: colors.primary },
  success: { solid: colors.successText, soft: '#A7F3D0', text: colors.successText },
  danger: { solid: colors.dangerText, soft: '#FECDD3', text: colors.dangerText },
  muted: { solid: colors.textMuted, soft: colors.border, text: colors.textSecondary },
};

export default function ApplicationStepper({ status }) {
  const { summary, steps } = getApplicationSteps(status);

  return <View accessible accessibilityLabel={summary} style={styles.wrap}>
    <View style={styles.row}>
      {steps.map((step, index) => {
        const palette = toneColors[step.tone] || toneColors.primary;
        const active = step.state !== 'upcoming';
        const isCurrent = step.state === 'current';
        const isDone = step.state === 'done';
        const nextActive = index < steps.length - 1 && steps[index + 1].state !== 'upcoming';
        return <React.Fragment key={step.key}>
          <View style={styles.node}>
            <View style={[
              styles.dot,
              active ? { backgroundColor: palette.solid, borderColor: palette.solid } : styles.dotUpcoming,
              isCurrent && { shadowColor: palette.solid, borderWidth: 3, borderColor: palette.soft },
            ]}>
              {isDone ? <AppIcon name="check" size={12} color={colors.white} />
                : isCurrent && step.tone === 'danger' ? <AppIcon name="close" size={12} color={colors.white} />
                  : isCurrent && step.tone === 'success' ? <AppIcon name="check" size={12} color={colors.white} />
                    : <View style={[styles.innerDot, active ? styles.innerDotActive : styles.innerDotUpcoming]} />}
            </View>
            <Text numberOfLines={1} style={[
              styles.label,
              isCurrent ? { color: palette.text, fontFamily: fonts.bold } : active ? styles.labelDone : styles.labelUpcoming,
            ]}>{step.label}</Text>
          </View>
          {index < steps.length - 1 ? (
            <View style={[styles.connector, { backgroundColor: nextActive ? palette.solid : colors.border }]} />
          ) : null}
        </React.Fragment>;
      })}
    </View>
  </View>;
}

const styles = StyleSheet.create({
  wrap: {
    paddingTop: spacing.xs,
    paddingBottom: 2,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  node: {
    alignItems: 'center',
    gap: 6,
    minWidth: 68,
  },
  dot: {
    width: 24,
    height: 24,
    borderRadius: borderRadius.full,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dotUpcoming: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
  },
  innerDot: {
    width: 7,
    height: 7,
    borderRadius: borderRadius.full,
  },
  innerDotActive: {
    backgroundColor: colors.white,
  },
  innerDotUpcoming: {
    backgroundColor: colors.border,
  },
  connector: {
    flex: 1,
    height: 2.5,
    borderRadius: 2,
    marginTop: 11,
    marginHorizontal: -4,
  },
  label: {
    fontFamily: fonts.medium,
    fontSize: 11,
    lineHeight: 15,
    textAlign: 'center',
  },
  labelDone: {
    color: colors.textPrimary,
  },
  labelUpcoming: {
    color: colors.textMuted,
  },
});
