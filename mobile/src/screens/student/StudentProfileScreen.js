import React, { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import AppIcon from '../../components/common/AppIcon';
import PrimaryButton from '../../components/common/PrimaryButton';
import SettingsButton from '../../components/common/SettingsButton';
import StudentAvatar from '../../components/common/StudentAvatar';
import { useAuthStore } from '../../store/useAuthStore';
import { colors, spacing, surfaces, typography } from '../../utils/theme';

function ProfileAction({ label, icon, onPress, disabled, tone = colors.textPrimary }) {
  return <Pressable accessibilityRole="button" accessibilityState={{ disabled: Boolean(disabled) }}
    onPress={onPress} disabled={disabled} style={({ pressed }) => [styles.action, pressed && styles.pressed]}>
    {icon ? <AppIcon name={icon} size={20} color={tone} /> : null}
    <Text style={[styles.actionLabel, { color: tone }]}>{label}</Text>
    <AppIcon name="next" size={17} color={colors.textMuted} />
  </Pressable>;
}

export default function StudentProfileScreen({ navigation }) {
  const user = useAuthStore(state => state.user);
  const refresh = useAuthStore(state => state.refreshProfile);
  const logout = useAuthStore(state => state.logout);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const profile = user?.profile || {};
  const reload = async () => {
    setRefreshing(true);
    setError('');
    try { await refresh(); }
    catch (failure) { setError(failure.message); }
    finally { setRefreshing(false); }
  };
  const confirmLogout = () => Alert.alert('Keluar dari akun?', 'Kamu perlu masuk kembali untuk membuka Finetern.', [
    { text: 'Batal', style: 'cancel' },
    { text: 'Keluar', style: 'destructive', onPress: () => logout().catch(failure => setError(failure.message)) },
  ]);

  return <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
    <ScrollView contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Text accessibilityRole="header" style={styles.title}>Profil</Text>
        <SettingsButton navigation={navigation} />
      </View>
      <View style={styles.identity}>
        <StudentAvatar size={72} />
        <View style={styles.identityText}>
          <Text style={styles.name}>{profile.nama_lengkap || user?.nama}</Text>
          <Text style={styles.body}>{profile.sekolah}</Text>
          {user?.canUseApp ? <View style={styles.verification}>
            <AppIcon name="check" size={16} color={colors.successText} />
            <Text style={styles.verified}>Siswa terverifikasi</Text>
          </View> : null}
        </View>
      </View>
      <PrimaryButton title="Edit profil" onPress={() => navigation.navigate('StudentProfileEdit')} />
      <View style={styles.section}>
        <Text accessibilityRole="header" style={styles.heading}>Biodata</Text>
        <Text style={styles.body}>{profile.biodata || 'Kamu belum menambahkan biodata.'}</Text>
      </View>
      <View style={styles.section}>
        <Text accessibilityRole="header" style={styles.heading}>Identitas terverifikasi</Text>
        {[['NISN', profile.nisn], ['Jurusan', profile.jurusan], ['Kelas', profile.kelas]].map(([label, value]) =>
          <View key={label} style={styles.field}>
            <Text style={styles.fieldLabel}>{label}</Text>
            <Text style={styles.fieldValue}>{value || 'Belum diisi'}</Text>
          </View>)}
        <ProfileAction label="Lihat status verifikasi" icon="school" onPress={() => navigation.navigate('VerificationStatus')} />
      </View>
      <View style={styles.section}>
        <Text accessibilityRole="header" style={styles.heading}>Akun</Text>
        <View style={styles.field}>
          <Text style={styles.fieldLabel}>Email</Text>
          <Text selectable style={styles.fieldValue}>{user?.email || 'Belum diisi'}</Text>
        </View>
        <ProfileAction label={refreshing ? 'Memuat profil…' : 'Muat ulang profil'} disabled={refreshing} onPress={reload} />
        <ProfileAction label="Keluar dari akun" tone={colors.primary} onPress={confirmLogout} />
        {error ? <Text accessibilityLiveRegion="polite" style={styles.error}>{error}</Text> : null}
      </View>
    </ScrollView>
  </SafeAreaView>;
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, gap: spacing.lg },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
  title: typography.display,
  identity: { ...surfaces.tint, flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  identityText: { flex: 1, gap: spacing.xs },
  name: typography.titleMedium,
  body: typography.bodyMedium,
  verification: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 2 },
  verified: { ...typography.bodySmall, color: colors.successText, flex: 1, fontWeight: '700' },
  section: { ...surfaces.card, gap: spacing.sm },
  heading: { ...typography.titleSmall, fontWeight: '700' },
  field: { paddingVertical: 6, gap: 3 },
  fieldLabel: typography.bodySmall,
  fieldValue: { ...typography.bodyMedium, color: colors.textPrimary },
  action: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 46, paddingVertical: 8 },
  actionLabel: { ...typography.control, flex: 1 },
  pressed: { opacity: 0.6 },
  error: { ...typography.bodyMedium, color: colors.dangerText },
});
