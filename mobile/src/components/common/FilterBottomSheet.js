import React, { useEffect, useRef, useState } from 'react';
import { Animated, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AppIcon from './AppIcon';
import PrimaryButton from './PrimaryButton';
import useReduceMotion from '../../hooks/useReduceMotion';
import { hapticSelection } from '../../utils/haptics';
import { borderRadius, colors, fonts, shadows, spacing, surfaces, typography } from '../../utils/theme';

export function countActiveVacancyFilters({ workMode = '', eligibleOnly = false, sort = 'latest' } = {}) {
  let count = 0;
  if (workMode) count += 1;
  if (eligibleOnly) count += 1;
  if (sort && sort !== 'latest') count += 1;
  return count;
}

export default function FilterBottomSheet({
  visible,
  workMode,
  eligibleOnly,
  sort,
  sortOptions,
  workModeOptions,
  onApply,
  onClose,
}) {
  const insets = useSafeAreaInsets();
  const reducedMotion = useReduceMotion();
  const [draftWorkMode, setDraftWorkMode] = useState(workMode);
  const [draftEligibleOnly, setDraftEligibleOnly] = useState(eligibleOnly);
  const [draftSort, setDraftSort] = useState(sort);

  const backdrop = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(280)).current;

  useEffect(() => {
    if (!visible) return;
    setDraftWorkMode(workMode);
    setDraftEligibleOnly(eligibleOnly);
    setDraftSort(sort);
    if (reducedMotion) {
      backdrop.setValue(1);
      translateY.setValue(0);
      return;
    }
    backdrop.setValue(0);
    translateY.setValue(240);
    Animated.parallel([
      Animated.timing(backdrop, { toValue: 1, duration: 180, useNativeDriver: true }),
      Animated.spring(translateY, { toValue: 0, speed: 24, bounciness: 4, useNativeDriver: true }),
    ]).start();
  }, [visible, workMode, eligibleOnly, sort, backdrop, translateY, reducedMotion]);

  const draftCount = countActiveVacancyFilters({
    workMode: draftWorkMode,
    eligibleOnly: draftEligibleOnly,
    sort: draftSort,
  });

  const resetDraft = () => {
    hapticSelection();
    setDraftWorkMode('');
    setDraftEligibleOnly(false);
    setDraftSort('latest');
  };

  const applyDraft = () => {
    onApply({
      workMode: draftWorkMode,
      eligibleOnly: draftEligibleOnly,
      sort: draftSort,
    });
    onClose();
  };

  return <Modal visible={visible} transparent animationType="none" statusBarTranslucent onRequestClose={onClose}>
    <View style={styles.root}>
      <Animated.View style={[styles.backdrop, { opacity: backdrop }]}>
        <Pressable style={StyleSheet.absoluteFill} accessibilityLabel="Tutup filter" onPress={onClose} />
      </Animated.View>
      <Animated.View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, spacing.md) + spacing.sm, transform: [{ translateY }] }]}>
        <View style={styles.handle} />
        <View style={styles.header}>
          <View style={styles.headerCopy}>
            <Text accessibilityRole="header" style={styles.title}>Filter & urutkan</Text>
            <Text style={styles.subtitle}>Sesuaikan daftar lowongan magang dengan kebutuhanmu.</Text>
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel="Tutup panel filter" onPress={onClose}
            style={({ pressed }) => [styles.closeBtn, pressed && styles.pressed]}>
            <AppIcon name="close" size={20} color={colors.textSecondary} />
          </Pressable>
        </View>

        <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
          <View style={styles.group}>
            <Text style={styles.groupLabel}>KELAYAKAN</Text>
            <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: draftEligibleOnly }}
              onPress={() => { hapticSelection(); setDraftEligibleOnly(value => !value); }}
              style={[styles.toggleRow, draftEligibleOnly && styles.toggleRowActive]}>
              <View style={styles.toggleCopy}>
                <Text style={styles.toggleTitle}>Hanya lowongan siap dilamar</Text>
                <Text style={styles.toggleDesc}>Tampilkan posisi yang syarat keterampilanmu sudah terpenuhi.</Text>
              </View>
              <View style={[styles.checkbox, draftEligibleOnly && styles.checkboxChecked]}>
                {draftEligibleOnly ? <AppIcon name="check" size={14} color={colors.white} /> : null}
              </View>
            </Pressable>
          </View>

          <View style={styles.group}>
            <Text style={styles.groupLabel}>URUTKAN</Text>
            <View style={styles.chips}>
              {sortOptions.map(([key, label]) => {
                const selected = draftSort === key;
                return <Pressable key={key} accessibilityRole="radio" accessibilityState={{ selected }}
                  onPress={() => { if (!selected) hapticSelection(); setDraftSort(key); }}
                  style={[surfaces.pill, selected && surfaces.selectedPill]}>
                  <Text style={[styles.chipText, selected && styles.chipTextActive]}>{label}</Text>
                </Pressable>;
              })}
            </View>
          </View>

          <View style={styles.group}>
            <Text style={styles.groupLabel}>SISTEM KERJA</Text>
            <View style={styles.chips}>
              {workModeOptions.map(([key, label]) => {
                const selected = draftWorkMode === key;
                return <Pressable key={key || 'all'} accessibilityRole="radio" accessibilityState={{ selected }}
                  onPress={() => { if (!selected) hapticSelection(); setDraftWorkMode(key); }}
                  style={[surfaces.pill, selected && surfaces.selectedPill]}>
                  <Text style={[styles.chipText, selected && styles.chipTextActive]}>{label}</Text>
                </Pressable>;
              })}
            </View>
          </View>
        </ScrollView>

        <View style={styles.footer}>
          <View style={styles.footerBtn}>
            <PrimaryButton title="Reset" variant="secondary" disabled={draftCount === 0} onPress={resetDraft} />
          </View>
          <View style={styles.footerPrimary}>
            <PrimaryButton title={draftCount > 0 ? `Terapkan (${draftCount})` : 'Terapkan'} onPress={applyDraft} />
          </View>
        </View>
      </Animated.View>
    </View>
  </Modal>;
}

const styles = StyleSheet.create({
  root: { flex: 1, justifyContent: 'flex-end' },
  backdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(48, 38, 42, 0.45)' },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: borderRadius['2xl'],
    borderTopRightRadius: borderRadius['2xl'],
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    maxHeight: '82%',
    gap: spacing.md,
    ...shadows.lg,
  },
  handle: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: borderRadius.full,
    backgroundColor: colors.border,
  },
  header: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: spacing.sm },
  headerCopy: { flex: 1, gap: 2 },
  title: typography.titleMedium,
  subtitle: typography.bodySmall,
  closeBtn: { ...surfaces.control, width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  body: { gap: spacing.lg, paddingBottom: spacing.xs },
  group: { gap: spacing.sm },
  groupLabel: { ...typography.labelBold, letterSpacing: 1, color: colors.textMuted },
  toggleRow: {
    ...surfaces.control,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: borderRadius.xl,
  },
  toggleRowActive: { borderColor: colors.primary, backgroundColor: colors.primaryLight },
  toggleCopy: { flex: 1, gap: 2 },
  toggleTitle: { ...typography.control, color: colors.textPrimary },
  toggleDesc: typography.bodySmall,
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: borderRadius.sm,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxChecked: { borderColor: colors.primary, backgroundColor: colors.primary },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  chipText: { ...typography.control, color: colors.textSecondary },
  chipTextActive: { color: colors.primary, fontFamily: fonts.bold },
  footer: { flexDirection: 'row', gap: spacing.sm, paddingTop: spacing.xs, borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.border },
  footerBtn: { flex: 1 },
  footerPrimary: { flex: 2 },
  pressed: { opacity: 0.7 },
});
