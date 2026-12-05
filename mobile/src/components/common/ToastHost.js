import React, { useEffect, useRef } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AppIcon from './AppIcon';
import useReduceMotion from '../../hooks/useReduceMotion';
import { useToastStore } from '../../store/useToastStore';
import { borderRadius, colors, fonts, shadows, spacing } from '../../utils/theme';

const tones = {
  success: { bg: '#1F4E3B', border: '#2E6C53', icon: 'check', iconColor: '#A7F3D0' },
  error: { bg: '#8E1E32', border: '#B23148', icon: 'close', iconColor: '#FECDD3' },
  info: { bg: colors.textPrimary, border: '#4A3E43', icon: 'bookmark', iconColor: colors.accentWarm },
};

export default function ToastHost() {
  const toast = useToastStore(state => state.toast);
  const hide = useToastStore(state => state.hide);
  const insets = useSafeAreaInsets();
  const reducedMotion = useReduceMotion();
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(-16)).current;

  useEffect(() => {
    if (!toast) {
      opacity.setValue(0);
      translateY.setValue(-16);
      return;
    }
    if (reducedMotion) {
      opacity.setValue(1);
      translateY.setValue(0);
      return;
    }
    opacity.setValue(0);
    translateY.setValue(-14);
    Animated.parallel([
      Animated.timing(opacity, { toValue: 1, duration: 180, useNativeDriver: true }),
      Animated.spring(translateY, { toValue: 0, speed: 24, bounciness: 5, useNativeDriver: true }),
    ]).start();
  }, [toast, opacity, translateY, reducedMotion]);

  if (!toast) return null;
  const theme = tones[toast.tone] || tones.info;

  return <View pointerEvents="box-none" style={[styles.container, { top: insets.top + 10 }]}>
    <Animated.View style={{ opacity, transform: [{ translateY }], width: '100%', maxWidth: 440 }}>
      <Pressable accessibilityRole="alert" accessibilityLiveRegion="polite"
        accessibilityLabel={toast.message} accessibilityHint="Ketuk untuk menutup notifikasi"
        onPress={hide} style={[styles.pill, { backgroundColor: theme.bg, borderColor: theme.border }]}>
        <View style={styles.iconWrap}><AppIcon name={theme.icon} size={17} color={theme.iconColor} /></View>
        <Text numberOfLines={2} style={styles.text}>{toast.message}</Text>
      </Pressable>
    </Animated.View>
  </View>;
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    left: spacing.md,
    right: spacing.md,
    zIndex: 999,
    alignItems: 'center',
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: 12,
    borderRadius: borderRadius.xl,
    borderWidth: 1,
    ...shadows.lg,
  },
  iconWrap: {
    width: 24,
    height: 24,
    borderRadius: borderRadius.full,
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    flex: 1,
    fontFamily: fonts.semiBold,
    fontSize: 13,
    lineHeight: 19,
    color: colors.white,
  },
});
