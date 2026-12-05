import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { borderRadius, colors, spacing, surfaces, typography } from '../../utils/theme';

export default function SectionTabs({ choices, value, onChange }) {
  return <View style={styles.row}>{choices.map(([key, label]) =>
    <Pressable key={key} accessibilityRole="tab" accessibilityState={{ selected: key === value }}
      onPress={() => onChange(key)} style={[styles.tab, key === value && styles.active]}>
      <Text style={[styles.label, key === value && styles.selected]}>{label}</Text>
    </Pressable>
  )}</View>;
}
const styles = StyleSheet.create({
  row: { ...surfaces.control, flexDirection: 'row', marginHorizontal: spacing.lg, marginVertical: spacing.sm, padding: spacing.xs, gap: spacing.xs, borderRadius: borderRadius.xl },
  tab: { flex: 1, minHeight: 44, padding: spacing.xs, justifyContent: 'center', borderRadius: borderRadius.lg, borderWidth: 1, borderColor: 'transparent' },
  active: surfaces.selectedPill,
  label: { ...typography.control, textAlign: 'center', color: colors.textSecondary },
  selected: { color: colors.primary, fontWeight: '700' },
});
