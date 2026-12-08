import React, { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, StyleSheet, View } from 'react-native';
import { borderRadius, colors, spacing, surfaces } from '../../utils/theme';

export function useSkeletonPulse() {
  const opacity = useRef(new Animated.Value(0.75)).current;
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    let mounted = true;
    AccessibilityInfo.isReduceMotionEnabled?.()
      .then(enabled => { if (mounted) setReduced(Boolean(enabled)); })
      .catch(() => {});
    const subscription = AccessibilityInfo.addEventListener?.('reduceMotionChanged', enabled => {
      if (mounted) setReduced(Boolean(enabled));
    });
    return () => {
      mounted = false;
      subscription?.remove?.();
    };
  }, []);

  useEffect(() => {
    if (reduced) {
      opacity.setValue(0.75);
      return undefined;
    }
    opacity.setValue(0.45);
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 1, duration: 800, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 0.45, duration: 800, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [opacity, reduced]);

  return opacity;
}

export function SkeletonBlock({ width = '100%', height = 14, radius = borderRadius.sm, style, opacity }) {
  const ownOpacity = useSkeletonPulse();
  return <Animated.View accessible={false}
    style={[styles.block, { width, height, borderRadius: radius, opacity: opacity || ownOpacity }, style]} />;
}

export function SkeletonCard({ hasIcon = true, lines = 3, opacity }) {
  const widths = ['74%', '52%', '86%', '40%'];
  return <View accessible={false} style={styles.card}>
    {hasIcon ? <SkeletonBlock width={40} height={40} radius={borderRadius.md} opacity={opacity} /> : null}
    <View style={styles.copy}>
      {Array.from({ length: lines }, (_, index) => (
        <SkeletonBlock key={index} width={widths[index % widths.length]} height={index === 0 ? 16 : 12} opacity={opacity} />
      ))}
    </View>
  </View>;
}

export function SkeletonList({ count = 3, hasIcon = true, lines = 3, label = 'Memuat data' }) {
  const opacity = useSkeletonPulse();
  return <View accessibilityRole="progressbar" accessibilityLabel={label} accessibilityLiveRegion="polite" style={styles.list}>
    {Array.from({ length: count }, (_, index) => (
      <SkeletonCard key={index} hasIcon={hasIcon} lines={lines} opacity={opacity} />
    ))}
  </View>;
}

export function SkeletonHeroCard({ label = 'Memeriksa aktivitasmu' }) {
  const opacity = useSkeletonPulse();
  return <View accessibilityRole="progressbar" accessibilityLabel={label} accessibilityLiveRegion="polite" style={styles.hero}>
    <View style={styles.heroRow}>
      <SkeletonBlock width={42} height={42} radius={borderRadius.md} opacity={opacity} />
      <View style={styles.copy}>
        <SkeletonBlock width="68%" height={18} opacity={opacity} />
        <SkeletonBlock width="92%" height={13} opacity={opacity} />
        <SkeletonBlock width="58%" height={13} opacity={opacity} />
      </View>
    </View>
    <SkeletonBlock width="100%" height={44} radius={borderRadius.lg} opacity={opacity} />
  </View>;
}

export function SkeletonDetail({ label = 'Memuat rincian' }) {
  const opacity = useSkeletonPulse();
  return <View accessibilityRole="progressbar" accessibilityLabel={label} accessibilityLiveRegion="polite" style={styles.detail}>
    <View style={styles.detailCard}>
      <SkeletonBlock width="78%" height={18} opacity={opacity} />
      <SkeletonBlock width="56%" height={13} opacity={opacity} />
      <SkeletonBlock width="42%" height={13} opacity={opacity} />
    </View>
    <View style={styles.detailTint}>
      <SkeletonBlock width="48%" height={16} opacity={opacity} />
      <SkeletonBlock width="94%" height={13} opacity={opacity} />
      <SkeletonBlock width="100%" height={46} radius={borderRadius.lg} opacity={opacity} />
    </View>
    <View style={styles.detailCard}>
      <SkeletonBlock width="40%" height={15} opacity={opacity} />
      <SkeletonBlock width="100%" height={13} opacity={opacity} />
      <SkeletonBlock width="88%" height={13} opacity={opacity} />
      <SkeletonBlock width="64%" height={13} opacity={opacity} />
    </View>
  </View>;
}

const styles = StyleSheet.create({
  block: { backgroundColor: colors.surfaceElevated },
  list: { gap: spacing.sm },
  card: { ...surfaces.card, flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm },
  copy: { flex: 1, gap: spacing.sm },
  hero: { ...surfaces.card, gap: spacing.md, borderRadius: borderRadius['2xl'] },
  heroRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  detail: { gap: spacing.md },
  detailCard: { ...surfaces.card, gap: spacing.sm },
  detailTint: { ...surfaces.tint, gap: spacing.sm },
});
