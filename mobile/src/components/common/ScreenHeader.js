import React from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import AppIcon from './AppIcon';
import { colors, spacing, surfaces, typography } from '../../utils/theme';

export default function ScreenHeader({ title, subtitle, onBack, eyebrow }) {
  const navigation = useNavigation();
  return <View style={styles.header}>
    {onBack ? <Pressable accessibilityRole="button" accessibilityLabel="Kembali" style={styles.action} onPress={onBack}><AppIcon name="back" /></Pressable> : null}
    <View style={styles.text}>{eyebrow ? <Text style={styles.eyebrow}>{eyebrow}</Text> : null}<Text accessibilityRole="header" style={eyebrow ? typography.display : typography.titleLarge}>{title}</Text>
      {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
    </View>
    {!onBack ? <Pressable accessibilityRole="button" accessibilityLabel="Buka profil" style={styles.action} onPress={() => navigation.navigate('Profil')}><AppIcon name="user" size={22} /></Pressable> : null}
  </View>;
}
const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.lg, paddingTop: spacing.md, paddingBottom: spacing.md, backgroundColor: colors.background },
  text: { flex: 1, gap: spacing.xs },
  eyebrow: { ...typography.labelBold, letterSpacing: 1.2, color: colors.primary },
  subtitle: typography.bodyMedium,
  action: { ...surfaces.control, width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
});
