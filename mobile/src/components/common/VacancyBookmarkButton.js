import React, { useEffect, useRef } from 'react';
import { ActivityIndicator, Animated, Pressable, StyleSheet, Text } from 'react-native';
import AppIcon from './AppIcon';
import useReduceMotion from '../../hooks/useReduceMotion';
import { hapticImpact } from '../../utils/haptics';
import { colors, spacing, surfaces, typography } from '../../utils/theme';

export default function VacancyBookmarkButton({ title, bookmarked, busy, disabled, onPress, showLabel = false }) {
  const scale = useRef(new Animated.Value(1)).current;
  const previous = useRef(bookmarked);
  const reducedMotion = useReduceMotion();

  useEffect(() => {
    if (!reducedMotion && bookmarked && !previous.current) {
      Animated.sequence([
        Animated.spring(scale, { toValue: 1.24, useNativeDriver: true, speed: 36, bounciness: 10 }),
        Animated.spring(scale, { toValue: 1, useNativeDriver: true, speed: 24, bounciness: 6 }),
      ]).start();
    }
    previous.current = bookmarked;
  }, [bookmarked, reducedMotion, scale]);

  const handlePress = (event) => {
    hapticImpact('medium');
    onPress?.(event);
  };

  return <Pressable accessibilityRole="button"
    accessibilityLabel={bookmarked ? `Hapus ${title} dari lowongan disimpan` : `Simpan ${title}`}
    accessibilityState={{ selected: bookmarked, busy, disabled: disabled || busy }}
    disabled={disabled || busy} onPress={handlePress}
    style={({ pressed }) => [styles.button, bookmarked && styles.saved, showLabel && styles.withLabel, pressed && styles.pressed]}>
    {busy
      ? <ActivityIndicator color={colors.primary} size="small" />
      : <Animated.View style={{ transform: [{ scale }] }}><AppIcon name="bookmark" size={21} filled={bookmarked} /></Animated.View>}
    {showLabel ? <Text style={styles.label}>{bookmarked ? 'Disimpan' : 'Simpan'}</Text> : null}
  </Pressable>;
}

const styles = StyleSheet.create({
  button: { ...surfaces.control, minWidth: 44, minHeight: 44, justifyContent: 'center', alignItems: 'center', flexDirection: 'row' },
  saved: surfaces.selectedPill,
  withLabel: { gap: spacing.xs, paddingHorizontal: spacing.sm },
  label: { ...typography.control, color: colors.primary },
  pressed: { opacity: 0.82, transform: [{ scale: 0.95 }] },
});
