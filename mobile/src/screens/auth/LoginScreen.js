import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import AuthLayout from '../../components/common/AuthLayout';
import AppIcon from '../../components/common/AppIcon';
import CustomInput from '../../components/common/CustomInput';
import PrimaryButton from '../../components/common/PrimaryButton';
import { useAuthStore } from '../../store/useAuthStore';
import { accountRoles } from '../../utils/accountRoles';
import { borderRadius, colors, spacing, surfaces, typography } from '../../utils/theme';

export default function LoginScreen({ route, navigation }) {
  const role = route.params?.role;
  const selected = accountRoles[role];
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const authenticate = useAuthStore(state => state.authenticate);
  const submit = async () => {
    if (busy) return;
    setError('');
    if (!selected) return navigation.replace('RoleSelection');
    if (!email.trim() || !password) return setError('Isi email dan kata sandi.');
    setBusy(true);
    try { await authenticate('login', { email, password }, role); }
    catch (failure) { setError(failure.message); }
    finally { setBusy(false); }
  };
  return <AuthLayout title={'Selamat datang\nkembali.'} subtitle="Masuk dan lanjutkan perjalananmu di Finetern." onBack={() => navigation.goBack()} backDisabled={busy}>
    <View style={styles.roleRow}><View style={styles.role}><AppIcon name={selected?.icon || 'user'} size={17} /><Text style={styles.roleLabel}>Masuk sebagai {selected?.label || 'pengguna'}</Text></View><Pressable accessibilityRole="button" accessibilityLabel="Ganti peran" disabled={busy} onPress={() => navigation.goBack()} style={styles.changeRole}><Text style={styles.link}>Ganti</Text><AppIcon name="next" size={15} /></Pressable></View>
    <View style={styles.fields}>
      <CustomInput label="Email" icon="mail" placeholder="nama@email.com" value={email} onChangeText={setEmail} keyboardType="email-address" autoComplete="email" editable={!busy} />
      <CustomInput label="Kata sandi" icon="lock" placeholder="Masukkan kata sandi" value={password} onChangeText={setPassword} secureTextEntry showPasswordToggle autoComplete="current-password" returnKeyType="go" onSubmitEditing={submit} editable={!busy} />
    </View>
    {error ? <View style={styles.errorBox}><Text accessibilityLiveRegion="polite" style={styles.error}>{error}</Text></View> : null}
    <PrimaryButton title="Masuk" onPress={submit} loading={busy} style={styles.button} />
    <View style={styles.register}><Text style={styles.note}>Belum punya akun?</Text><Pressable accessibilityRole="button" accessibilityLabel="Daftar akun" onPress={() => navigation.navigate('Register', { role })} disabled={busy} style={styles.registerLink}><Text style={styles.link}>Daftar sekarang</Text><AppIcon name="arrow" size={16} /></Pressable></View>
    <View style={styles.helpRow}>
      <Pressable accessibilityRole="button" onPress={() => navigation.navigate('Help')} disabled={busy} style={styles.help}>
        <Text style={styles.link}>Lupa kata sandi?</Text>
      </Pressable>
      <Text style={styles.note}>·</Text>
      <Pressable accessibilityRole="button" onPress={() => navigation.navigate('Help')} disabled={busy} style={styles.help}>
        <Text style={styles.link}>Bantuan masuk</Text>
      </Pressable>
    </View>
  </AuthLayout>;
}
const styles = StyleSheet.create({
  roleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 },
  role: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.sm, paddingVertical: spacing.xs, borderRadius: borderRadius.full, backgroundColor: colors.primaryLight },
  roleLabel: { ...typography.control, color: colors.primary, flexShrink: 1 },
  changeRole: { flexDirection: 'row', alignItems: 'center', gap: 3, minHeight: 44, paddingHorizontal: 4 },
  fields: { ...surfaces.card, gap: spacing.md },
  button: { minHeight: 52 },
  link: { ...typography.control, color: colors.primary },
  note: typography.bodyMedium,
  register: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', flexWrap: 'wrap', gap: 5 },
  registerLink: { flexDirection: 'row', alignItems: 'center', gap: 5, minHeight: 44, paddingHorizontal: 4 },
  helpRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.xs, flexWrap: 'wrap' },
  help: { alignSelf: 'center', justifyContent: 'center', minHeight: 44, paddingHorizontal: spacing.sm },
  errorBox: { ...surfaces.tint, backgroundColor: colors.errorBg },
  error: { ...typography.bodyMedium, color: colors.dangerText },
});
