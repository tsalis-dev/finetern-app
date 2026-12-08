import React from 'react';
import { ScrollView, KeyboardAvoidingView, Platform, Text, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import AppIcon from './AppIcon';
import AmbientHeaderWash from './AmbientHeaderWash';
import BrandLogo from './BrandLogo';
import { colors, spacing, surfaces, typography } from '../../utils/theme';

export default function FormScreen({ title, subtitle, children, onBack, backDisabled = false, header, headerAction, refreshControl, ambientTop = false }) {
  const leading = onBack ? <Pressable accessibilityRole="button" accessibilityLabel="Kembali" disabled={backDisabled}
    onPress={onBack} style={styles.back}><AppIcon name="back" size={20} /><Text style={styles.backLabel}>Kembali</Text></Pressable>
    : <BrandLogo size={30} />;
  return <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
    {ambientTop ? <AmbientHeaderWash /> : null}
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content} refreshControl={refreshControl}>
        {headerAction ? <View style={styles.topBar}>{leading}{headerAction}</View> : leading}
        {header || <View style={styles.heading}>
          <Text accessibilityRole="header" style={typography.titleLarge}>{title}</Text>
          {subtitle ? <Text style={typography.bodyMedium}>{subtitle}</Text> : null}
        </View>}
        {children}
      </ScrollView>
    </KeyboardAvoidingView>
  </SafeAreaView>;
}
const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  content: { flexGrow: 1, width: '100%', maxWidth: 640, alignSelf: 'center', padding: spacing.lg, paddingBottom: spacing.xl, gap: spacing.md },
  heading: { gap: spacing.xs },
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
  back: { ...surfaces.control, flexDirection: 'row', alignItems: 'center', gap: spacing.sm, minHeight: 44, alignSelf: 'flex-start', paddingHorizontal: spacing.sm },
  backLabel: { ...typography.control, color: colors.primary },
});
