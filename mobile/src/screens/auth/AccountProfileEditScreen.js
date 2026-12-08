import React, { useRef, useState } from 'react';
import { Alert, Keyboard, StyleSheet, Text, View } from 'react-native';
import { usePreventRemove } from '@react-navigation/native';
import FormScreen from '../../components/common/FormScreen';
import CustomInput from '../../components/common/CustomInput';
import PrimaryButton from '../../components/common/PrimaryButton';
import { useAuthStore } from '../../store/useAuthStore';
import { showToast } from '../../store/useToastStore';
import { colors, spacing, surfaces, typography } from '../../utils/theme';

export default function AccountProfileEditScreen({ navigation }) {
  const user = useAuthStore(state => state.user);
  const save = useAuthStore(state => state.saveAccountProfile);
  const profile = user?.profile || {};
  const isIndustry = user?.role === 'industri';
  const isCoordinator = user?.role === 'sekolah' && user?.posisi === 'koordinator';

  const initial = isIndustry
    ? {
      sektor: profile.sektor_industri || '',
      kota: profile.kota_domisili || '',
      deskripsiPerusahaan: profile.deskripsi_perusahaan || '',
    }
    : isCoordinator
      ? {
        nama: profile.nama_lengkap || '',
        akreditasi: profile.akreditasi || '',
        alamat: profile.alamat || '',
      }
      : { nama: profile.nama_lengkap || '' };

  const [baseline, setBaseline] = useState(initial);
  const [values, setValues] = useState(initial);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const locked = useRef(false);

  const dirty = Object.keys(baseline).some(key => values[key].trim() !== baseline[key].trim());

  usePreventRemove(dirty || saving, ({ data }) => {
    if (saving) return;
    Alert.alert('Buang perubahan profil?', 'Perubahan yang belum disimpan akan dibuang.', [
      { text: 'Lanjut edit', style: 'cancel' },
      { text: 'Buang perubahan', style: 'destructive', onPress: () => navigation.dispatch(data.action) },
    ]);
  });

  const update = (key, value) => {
    setValues(current => ({ ...current, [key]: value }));
    setSaved(false);
    setError('');
  };

  const submit = async () => {
    if (locked.current || !dirty) return;
    setError('');
    setSaved(false);
    Keyboard.dismiss();
    if (isIndustry) {
      if (!values.sektor.trim() || !values.kota.trim()) {
        setError('Sektor industri dan kota wajib diisi.');
        return;
      }
    } else {
      if (!values.nama.trim()) {
        setError('Nama lengkap wajib diisi.');
        return;
      }
      if (isCoordinator && !values.alamat.trim()) {
        setError('Alamat sekolah wajib diisi.');
        return;
      }
    }

    locked.current = true;
    setSaving(true);
    try {
      const payload = Object.fromEntries(Object.entries(values).map(([key, value]) => [key, value.trim()]));
      const updated = await save(payload);
      if (!updated) return;
      const nextProfile = updated.profile || {};
      const next = isIndustry
        ? {
          sektor: nextProfile.sektor_industri || '',
          kota: nextProfile.kota_domisili || '',
          deskripsiPerusahaan: nextProfile.deskripsi_perusahaan || '',
        }
        : isCoordinator
          ? {
            nama: nextProfile.nama_lengkap || '',
            akreditasi: nextProfile.akreditasi || '',
            alamat: nextProfile.alamat || '',
          }
          : { nama: nextProfile.nama_lengkap || '' };
      setBaseline(next);
      setValues(next);
      setSaved(true);
      showToast('Perubahan profil tersimpan.', { tone: 'success' });
    } catch (failure) {
      setError(failure.message || 'Profil belum dapat disimpan. Coba lagi.');
    } finally {
      locked.current = false;
      setSaving(false);
    }
  };

  return <FormScreen title="Edit profil" subtitle={isIndustry ? 'Lengkapi profil perusahaan agar siswa mengenal industrimu.' : isCoordinator ? 'Perbarui nama pribadi serta akreditasi dan alamat sekolah.' : 'Perbarui nama lengkap guru.'}
    onBack={() => navigation.goBack()} backDisabled={saving}>
    <View style={styles.card}>
      {isIndustry ? <>
        <CustomInput label="Sektor industri" value={values.sektor} onChangeText={value => update('sektor', value)} maxLength={100} editable={!saving} />
        <CustomInput label="Kota domisili" value={values.kota} onChangeText={value => update('kota', value)} maxLength={100} editable={!saving} />
        <CustomInput label="Deskripsi perusahaan (opsional)" value={values.deskripsiPerusahaan} onChangeText={value => update('deskripsiPerusahaan', value)}
          multiline maxLength={2000} editable={!saving} placeholder="Ceritakan bidang usaha dan lingkungan belajar magang di perusahaanmu."
          helperText={`${values.deskripsiPerusahaan.length} / 2000 karakter`} />
      </> : <>
        <CustomInput label="Nama lengkap" value={values.nama} onChangeText={value => update('nama', value)} maxLength={150} autoCapitalize="words" editable={!saving} />
        {isCoordinator ? <>
          <CustomInput label="Akreditasi sekolah (opsional)" value={values.akreditasi} onChangeText={value => update('akreditasi', value)}
            maxLength={10} placeholder="Misalnya, A" editable={!saving} />
          <CustomInput label="Alamat sekolah" value={values.alamat} onChangeText={value => update('alamat', value)}
            multiline maxLength={1000} editable={!saving} />
        </> : null}
      </>}
    </View>
    {error ? <Text accessibilityLiveRegion="polite" style={styles.error}>{error}</Text> : null}
    {saved ? <Text accessibilityLiveRegion="polite" style={styles.success}>Perubahan profil tersimpan.</Text> : null}
    <PrimaryButton title="Simpan perubahan" onPress={submit} loading={saving} disabled={!dirty && !saving} />
  </FormScreen>;
}

const styles = StyleSheet.create({
  card: { ...surfaces.card, gap: spacing.md },
  error: { ...typography.bodyMedium, color: colors.dangerText },
  success: { ...typography.bodyMedium, color: colors.successText },
});
