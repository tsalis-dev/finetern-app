import React, { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import AppIcon from '../../components/common/AppIcon';
import PrimaryButton from '../../components/common/PrimaryButton';
import StudentAvatar from '../../components/common/StudentAvatar';
import { useAuthStore } from '../../store/useAuthStore';
import { colors, spacing } from '../../utils/theme';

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
      <Text accessibilityRole="header" style={styles.title}>Profil</Text>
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
  title: { color: colors.textPrimary, fontSize: 30, lineHeight: 38, fontWeight: '700', letterSpacing: -0.6 },
  identity: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  identityText: { flex: 1, gap: spacing.xs },
  name: { color: colors.textPrimary, fontSize: 21, lineHeight: 28, fontWeight: '700' },
  body: { color: colors.textSecondary, fontSize: 15, lineHeight: 23 },
  verification: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 2 },
  verified: { color: colors.successText, fontSize: 13, flex: 1, fontWeight: '600' },
  section: { gap: spacing.sm, borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.border, paddingTop: spacing.md },
  heading: { color: colors.textPrimary, fontSize: 17, lineHeight: 24, fontWeight: '700' },
  field: { paddingVertical: 6, gap: 3 },
  fieldLabel: { color: colors.textSecondary, fontSize: 12, lineHeight: 18 },
  fieldValue: { color: colors.textPrimary, fontSize: 15, lineHeight: 22 },
  action: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 46, paddingVertical: 8 },
  actionLabel: { flex: 1, fontSize: 15, lineHeight: 22, fontWeight: '600' },
  pressed: { opacity: 0.6 },
  error: { color: colors.primaryDark, fontSize: 14, lineHeight: 21 },
});
