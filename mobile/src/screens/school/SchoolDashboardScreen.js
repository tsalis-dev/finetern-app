import React from 'react';
import { Pressable, Text, View, StyleSheet } from 'react-native';
import AppIcon from '../../components/common/AppIcon';
import ActivityButton from '../../components/common/ActivityButton';
import FormScreen from '../../components/common/FormScreen';
import PrimaryButton from '../../components/common/PrimaryButton';
import { useAuthStore } from '../../store/useAuthStore';
import { colors, spacing, surfaces, typography } from '../../utils/theme';

const shortcuts = [
  ['Validasi', 'check', 'Verifikasi akun', { reviewStatus: 'pending', kind: '' }],
  ['SchoolApplications', 'briefcase', 'Pantau lamaran siswa'],
  ['Profil', 'user', 'Profil guru'],
];

export default function SchoolDashboardScreen({ navigation }) {
  const user = useAuthStore(state => state.user);
  return <FormScreen title={'Halo, ' + (user?.nama?.split(' ')[0] || 'Guru') + '.'} subtitle={user?.sekolah}
    headerAction={<ActivityButton navigation={navigation} />}>
    <View style={styles.feature}>
      <View style={styles.mark}><AppIcon name="folder" /></View>
      <Text accessibilityRole="header" style={styles.heading}>Pemeriksaan karya</Text>
      <Text style={styles.body}>Buka bukti proyek siswa, lalu beri nilai atau masukan untuk pengajuannya.</Text>
      <PrimaryButton title="Buka antrean karya" variant="secondary" onPress={() => navigation.navigate('Karya', { reviewStatus: 'pending' })} />
    </View>
    <View style={styles.links}>
      {shortcuts.map(([route, icon, label, params], index) => <Pressable key={route} accessibilityRole="button"
        style={({ pressed }) => [styles.row, index < shortcuts.length - 1 && styles.divider, pressed && styles.pressed]} onPress={() => navigation.navigate(route, params)}>
        <AppIcon name={icon} size={21} />
        <Text style={styles.label}>{label}</Text>
        <AppIcon name="next" size={18} color={colors.textMuted} />
      </Pressable>)}
    </View>
  </FormScreen>;
}

const styles = StyleSheet.create({
  feature: { ...surfaces.feature, gap: spacing.md },
  mark: { ...surfaces.icon, width: 42, height: 42 },
  heading: { ...typography.titleMedium, color: colors.white },
  body: { ...typography.bodyMedium, color: colors.onPrimaryMuted },
  links: { ...surfaces.card, paddingVertical: spacing.xs },
  row: { minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.sm },
  divider: { borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.border },
  label: { ...typography.titleSmall, flex: 1 },
  pressed: { opacity: 0.65 },
});
