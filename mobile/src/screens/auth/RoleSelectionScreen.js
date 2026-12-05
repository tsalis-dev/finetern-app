import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import AuthLayout from '../../components/common/AuthLayout';
import AppIcon from '../../components/common/AppIcon';
import { accountRoles } from '../../utils/accountRoles';
import { colors, spacing, surfaces, typography } from '../../utils/theme';

export default function RoleSelectionScreen({ navigation }) {
  return <AuthLayout title="Masuk sebagai siapa?" subtitle="Pilih peran yang sesuai dengan akunmu." onBack={() => navigation.goBack()}>
    <View style={styles.roles}>{Object.entries(accountRoles).map(([role, details]) => <Pressable key={role}
      accessibilityRole="button" accessibilityLabel={'Masuk sebagai ' + details.label.toLowerCase()}
      onPress={() => navigation.navigate('Login', { role })}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
      <View style={[styles.icon, role === 'sekolah' && styles.warm]}><AppIcon name={details.icon} size={25} /></View>
      <View style={styles.description}><Text style={styles.title}>{details.label}</Text><Text style={styles.body}>{details.description}</Text></View>
      <AppIcon name="arrow" size={20} />
    </Pressable>)}</View>
  </AuthLayout>;
}
const styles = StyleSheet.create({
  roles: { gap: spacing.sm },
  card: { ...surfaces.card, minHeight: 84, flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  icon: { ...surfaces.icon, padding: spacing.sm },
  warm: { backgroundColor: colors.accentWarm },
  description: { flex: 1, gap: 5 },
  title: { ...typography.titleSmall, fontWeight: '700' },
  body: typography.bodyMedium,
  pressed: { borderColor: colors.primary, backgroundColor: colors.primaryLight },
});
