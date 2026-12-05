import React from 'react';
import { Pressable, Text, View, StyleSheet } from 'react-native';
import AppIcon from '../../components/common/AppIcon';
import FormScreen from '../../components/common/FormScreen';
import PrimaryButton from '../../components/common/PrimaryButton';
import { useAuthStore } from '../../store/useAuthStore';
import { colors, spacing, borderRadius } from '../../utils/theme';

const shortcuts = [
  ['Validasi', 'check', 'Verifikasi akun', { reviewStatus: 'pending', kind: '' }],
  ['SchoolApplications', 'briefcase', 'Pantau lamaran siswa'],
  ['Profil', 'user', 'Profil guru'],
];

export default function SchoolDashboardScreen({ navigation }) {
  const user = useAuthStore(state => state.user);
  return <FormScreen title={'Halo, ' + (user?.nama?.split(' ')[0] || 'Guru') + '.'} subtitle={user?.sekolah}>
    <View style={styles.feature}>
      <View style={styles.mark}><AppIcon name="folder" /></View>
      <Text accessibilityRole="header" style={styles.heading}>Pemeriksaan karya</Text>
      <Text style={styles.body}>Buka bukti proyek siswa, lalu beri nilai atau masukan untuk pengajuannya.</Text>
      <PrimaryButton title="Buka antrean karya" onPress={() => navigation.navigate('Karya', { reviewStatus: 'pending' })} />
    </View>
    <View style={styles.links}>
      {shortcuts.map(([route, icon, label, params]) => <Pressable key={route} accessibilityRole="button"
        style={({ pressed }) => [styles.row, pressed && styles.pressed]} onPress={() => navigation.navigate(route, params)}>
        <AppIcon name={icon} size={21} />
        <Text style={styles.label}>{label}</Text>
        <AppIcon name="next" size={18} color={colors.textMuted} />
      </Pressable>)}
    </View>
  </FormScreen>;
}

const styles = StyleSheet.create({
  feature: { padding: spacing.md, backgroundColor: colors.primaryLight, borderRadius: borderRadius.lg, gap: spacing.sm },
  mark: { width: 42, height: 42, borderRadius: borderRadius.md, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center' },
  heading: { fontSize: 21, lineHeight: 28, fontWeight: '700', color: colors.textPrimary },
  body: { color: colors.textSecondary, lineHeight: 22 },
  links: { borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.border },
  row: { minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.sm, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.border },
  label: { flex: 1, fontSize: 15, lineHeight: 22, fontWeight: '600', color: colors.textPrimary },
  pressed: { opacity: 0.65 },
});
