import React, { useState } from 'react';
import { Alert, Text, View, StyleSheet } from 'react-native';
import FormScreen from '../../components/common/FormScreen';
import PrimaryButton from '../../components/common/PrimaryButton';
import SettingsButton from '../../components/common/SettingsButton';
import { useAuthStore } from '../../store/useAuthStore';
import { colors, spacing, surfaces, typography } from '../../utils/theme';

export default function AccountProfileScreen({ navigation }) {
  const user = useAuthStore(state => state.user);
  const refresh = useAuthStore(state => state.refreshProfile);
  const logout = useAuthStore(state => state.logout);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const profile = user?.profile || {};
  const fields = [['Email', user?.email], ...(user?.role === 'siswa' ? [['Nama lengkap', profile.nama_lengkap], ['NISN', profile.nisn], ['Sekolah', profile.sekolah], ['Jurusan', profile.jurusan], ['Kelas', profile.kelas], ['Biodata', profile.biodata]]
    : user?.role === 'sekolah' ? [['Nama lengkap', profile.nama_lengkap], ['Sekolah', profile.sekolah], ['Kewenangan', profile.posisi === 'koordinator' ? 'Koordinator sekolah' : 'Guru'], ['Akreditasi', profile.akreditasi], ['Alamat sekolah', profile.alamat]]
      : [['Nama industri', profile.nama_industri], ['Sektor', profile.sektor_industri], ['Kota', profile.kota_domisili], ['Deskripsi', profile.deskripsi_perusahaan]])];
  return <FormScreen title={user?.nama || 'Profil akun'} subtitle="Identitas akun yang tersimpan di Finetern."
    headerAction={<SettingsButton navigation={navigation} />}>
    <View style={styles.card}>{fields.map(([label, value]) => <View key={label} style={styles.row}><Text style={styles.label}>{label}</Text><Text style={styles.value}>{value || 'Belum diisi'}</Text></View>)}</View>
    {error ? <Text style={{ color: colors.error }}>{error}</Text> : null}
    {user?.canUseApp && ['sekolah', 'industri'].includes(user?.role) ? <PrimaryButton title="Edit profil" onPress={() => navigation.navigate('AccountProfileEdit')} /> : null}
    <PrimaryButton title="Muat ulang profil" variant="secondary" loading={busy} onPress={async () => { setBusy(true); setError(''); try { await refresh(); } catch (f) { setError(f.message); } finally { setBusy(false); } }} />
    <PrimaryButton title="Lihat status verifikasi" variant="secondary" onPress={() => navigation.navigate('VerificationStatus')} />
    <PrimaryButton title="Keluar dari akun" variant="outline" onPress={() => Alert.alert('Keluar dari akun?', 'Kamu perlu masuk kembali untuk membuka Finetern.', [
      { text: 'Batal', style: 'cancel' },
      { text: 'Keluar', style: 'destructive', onPress: () => logout().catch(f => setError(f.message)) },
    ])} />
  </FormScreen>;
}
const styles = StyleSheet.create({ card: { ...surfaces.card, gap: spacing.md }, row: { gap: spacing.xs }, label: typography.bodySmall, value: { ...typography.bodyMedium, color: colors.textPrimary } });
