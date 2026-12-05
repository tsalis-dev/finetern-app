import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text } from 'react-native';
import AppIcon from './AppIcon';
import { colors, spacing, surfaces, typography } from '../../utils/theme';

export default function VacancyBookmarkButton({ title, bookmarked, busy, disabled, onPress, showLabel = false }) {
  return <Pressable accessibilityRole="button"
    accessibilityLabel={bookmarked ? `Hapus ${title} dari lowongan disimpan` : `Simpan ${title}`}
    accessibilityState={{ selected: bookmarked, busy, disabled: disabled || busy }}
    disabled={disabled || busy} onPress={onPress}
    style={({ pressed }) => [styles.button, bookmarked && styles.saved, showLabel && styles.withLabel, pressed && styles.pressed]}>
    {busy ? <ActivityIndicator color={colors.primary} size="small" /> : <AppIcon name="bookmark" size={21} filled={bookmarked} />}
    {showLabel ? <Text style={styles.label}>{bookmarked ? 'Disimpan' : 'Simpan'}</Text> : null}
  </Pressable>;
}

const styles = StyleSheet.create({
  button: { ...surfaces.control, minWidth: 44, minHeight: 44, justifyContent: 'center', alignItems: 'center', flexDirection: 'row' },
  saved: surfaces.selectedPill,
  withLabel: { gap: spacing.xs, paddingHorizontal: spacing.sm },
  label: { ...typography.control, color: colors.primary },
  pressed: { opacity: 0.75 },
});
