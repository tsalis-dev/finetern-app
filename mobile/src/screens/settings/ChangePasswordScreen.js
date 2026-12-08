import React, { useRef, useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import CustomInput from '../../components/common/CustomInput';
import FormScreen from '../../components/common/FormScreen';
import PrimaryButton from '../../components/common/PrimaryButton';
import { useAuthStore } from '../../store/useAuthStore';
import { colors, spacing, surfaces, typography } from '../../utils/theme';

export default function ChangePasswordScreen({ navigation }) {
  const changePassword = useAuthStore(state => state.changePassword);
  const [currentPassword, setCurrent] = useState('');
  const [newPassword, setNew] = useState('');
  const [passwordConfirmation, setConfirmation] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const savingRef = useRef(false);

  const submit = async () => {
    if (savingRef.current) return;
    if (!currentPassword) return setError('Isi kata sandi saat ini.');
    if (newPassword.length < 8) return setError('Kata sandi baru minimal 8 karakter.');
    if (newPassword === currentPassword) return setError('Pilih kata sandi yang berbeda.');
    if (passwordConfirmation !== newPassword) return setError('Konfirmasi kata sandi baru tidak sesuai.');
    savingRef.current = true;
    setSaving(true);
    setError('');
    try {
      const changed = await changePassword({ currentPassword, newPassword, passwordConfirmation });
      if (changed) Alert.alert('Kata sandi diperbarui', 'Masuk lagi dengan kata sandi baru.');
    } catch (failure) {
      setError(failure.message);
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  };

  return <FormScreen title="Ganti kata sandi" onBack={() => navigation.goBack()} backDisabled={saving}>
    <View style={styles.fields}>
      <CustomInput label="Kata sandi saat ini" value={currentPassword} onChangeText={setCurrent}
        autoComplete="current-password" secureTextEntry showPasswordToggle editable={!saving} />
      <CustomInput label="Kata sandi baru" helperText="Minimal 8 karakter." value={newPassword} onChangeText={setNew}
        autoComplete="new-password" secureTextEntry showPasswordToggle editable={!saving} />
      <CustomInput label="Ulangi kata sandi baru" value={passwordConfirmation} onChangeText={setConfirmation}
        autoComplete="new-password" secureTextEntry showPasswordToggle editable={!saving}
        returnKeyType="done" onSubmitEditing={submit} />
    </View>
    <Text style={typography.bodyMedium}>Setelah menyimpan, kamu perlu masuk lagi di semua perangkat.</Text>
    {error ? <Text accessibilityLiveRegion="polite" style={styles.error}>{error}</Text> : null}
    <PrimaryButton title="Simpan kata sandi" onPress={submit} loading={saving} />
  </FormScreen>;
}

const styles = StyleSheet.create({
  fields: { ...surfaces.card, gap: spacing.md },
  error: { ...typography.bodyMedium, color: colors.dangerText },
});
