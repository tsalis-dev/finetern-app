import React, { useRef } from 'react';
import { Animated, Pressable, Text, StyleSheet, ActivityIndicator } from 'react-native';
import useReduceMotion from '../../hooks/useReduceMotion';
import { hapticImpact } from '../../utils/haptics';
import { colors, borderRadius, spacing, typography } from '../../utils/theme';

export default function PrimaryButton({
  title,
  onPress,
  variant = 'primary', // 'primary' | 'secondary' | 'outline' | 'danger'
  loading = false,
  disabled = false,
  haptic = 'auto', // 'auto' | 'light' | 'medium' | 'none'
  style,
  textStyle,
}) {
  const scale = useRef(new Animated.Value(1)).current;
  const reducedMotion = useReduceMotion();
  const isDisabled = disabled || loading;

  const getBackgroundColor = (pressed) => {
    if (disabled) return colors.border;
    if (variant === 'secondary') return pressed ? colors.border : colors.surfaceElevated;
    if (variant === 'outline') return pressed ? colors.primaryLight : 'transparent';
    if (variant === 'danger') return pressed ? colors.primaryDark : colors.dangerText;
    return pressed ? colors.primaryDark : colors.primary;
  };

  const getTextColor = () => {
    if (disabled) return colors.textMuted;
    if (variant === 'secondary') return colors.textPrimary;
    if (variant === 'outline') return colors.primary;
    return colors.white;
  };

  const animateTo = (value) => {
    if (reducedMotion || isDisabled) return;
    Animated.spring(scale, {
      toValue: value,
      useNativeDriver: true,
      speed: 32,
      bounciness: 4,
    }).start();
  };

  const handlePress = (event) => {
    if (haptic !== 'none') {
      const styleChoice = haptic === 'auto'
        ? (variant === 'danger' ? 'medium' : 'light')
        : haptic;
      hapticImpact(styleChoice);
    }
    onPress?.(event);
  };

  return (
    <Animated.View style={{ transform: [{ scale }] }}>
      <Pressable
        onPress={handlePress}
        onPressIn={() => animateTo(0.97)}
        onPressOut={() => animateTo(1)}
        disabled={isDisabled}
        style={({ pressed }) => [
          styles.button,
          { backgroundColor: getBackgroundColor(pressed) },
          variant === 'outline' && styles.outlineBorder,
          style,
        ]}
        accessibilityRole="button"
        accessibilityState={{ disabled: isDisabled, busy: loading }}
      >
        {loading ? (
          <ActivityIndicator color={getTextColor()} size="small" />
        ) : (
          <Text style={[styles.text, { color: getTextColor() }, textStyle]}>
            {title}
          </Text>
        )}
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 48, // Standar aksesibilitas WCAG touch-target
    paddingVertical: spacing.sm + 4,
    paddingHorizontal: spacing.md,
    borderRadius: borderRadius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
  },
  outlineBorder: {
    borderWidth: 1.5,
    borderColor: colors.primary,
  },
  text: {
    ...typography.control,
    flexShrink: 1,
    textAlign: 'center',
  },
});
