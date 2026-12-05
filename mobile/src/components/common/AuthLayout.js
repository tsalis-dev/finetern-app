import React from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import AppIcon from './AppIcon';
import BrandLogo from './BrandLogo';
import { colors, spacing, surfaces, typography } from '../../utils/theme';

export default function AuthLayout({ title, subtitle, onBack, backDisabled = false, children }) {
  return <SafeAreaView style={styles.safe}>
    <KeyboardAvoidingView style={styles.safe} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
        <Pressable accessibilityRole="button" accessibilityLabel="Kembali" disabled={backDisabled} onPress={onBack} style={styles.back}><AppIcon name="back" size={20} /><Text style={styles.backLabel}>Kembali</Text></Pressable>
        <View style={styles.hero}>
          <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={styles.watermark}><BrandLogo markOnly size={176} color={colors.white} /></View>
          <BrandLogo size={30} color={colors.white} />
          <View style={styles.message}><Text accessibilityRole="header" style={styles.title}>{title}</Text><Text style={styles.subtitle}>{subtitle}</Text></View>
        </View>
        {children}
      </ScrollView>
    </KeyboardAvoidingView>
  </SafeAreaView>;
}
const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  content: { flexGrow: 1, width: '100%', maxWidth: 520, alignSelf: 'center', padding: spacing.lg, paddingTop: spacing.sm, gap: spacing.md },
  back: { ...surfaces.control, flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: spacing.sm, minHeight: 44, paddingHorizontal: spacing.sm },
  backLabel: { ...typography.control, color: colors.primary },
  hero: { ...surfaces.feature, padding: spacing.lg, gap: spacing.md, overflow: 'hidden' },
  watermark: { position: 'absolute', right: -24, bottom: -28, opacity: 0.07 },
  message: { gap: spacing.sm },
  title: { ...typography.display, color: colors.white },
  subtitle: { ...typography.bodyMedium, color: colors.onPrimaryMuted },
});
