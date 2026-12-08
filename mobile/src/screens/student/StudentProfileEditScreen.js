import React, { useRef, useState } from 'react';
import { Alert, Keyboard, Pressable, StyleSheet, Text, View } from 'react-native';
import { usePreventRemove } from '@react-navigation/native';
import * as ImagePicker from 'expo-image-picker';
import FormScreen from '../../components/common/FormScreen';
import CustomInput from '../../components/common/CustomInput';
import PrimaryButton from '../../components/common/PrimaryButton';
import StudentAvatar from '../../components/common/StudentAvatar';
import { useAuthStore } from '../../store/useAuthStore';
import { showToast } from '../../store/useToastStore';
import { colors, spacing, surfaces, typography } from '../../utils/theme';

const bioLimit = 500;
const photoLimit = 2 * 1024 * 1024;

export default function StudentProfileEditScreen({ navigation }) {
  const profile = useAuthStore(state => state.user?.profile);
  const save = useAuthStore(state => state.saveStudentProfile);
  const [originalBio, setOriginalBio] = useState(profile?.biodata || '');
  const [bio, setBio] = useState(originalBio);
  const [photo, setPhoto] = useState(null);
  const [removePhoto, setRemovePhoto] = useState(false);
  const [picking, setPicking] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const locked = useRef(false);
  const bioChanged = bio.trim() !== originalBio.trim();
  const dirty = bioChanged || Boolean(photo) || removePhoto;
  const busy = picking || saving;
  const bioTooLong = bioChanged && bio.trim().length > bioLimit;

  usePreventRemove(dirty || saving, ({ data }) => {
    if (saving) return;
    Alert.alert('Buang perubahan profil?', 'Biodata dan foto yang belum disimpan akan dibuang.', [
      { text: 'Lanjut edit', style: 'cancel' },
      { text: 'Buang perubahan', style: 'destructive', onPress: () => navigation.dispatch(data.action) },
    ]);
  });

  const pick = async () => {
    if (locked.current) return;
    locked.current = true;
    Keyboard.dismiss();
    setPicking(true);
    setError('');
    try {
      const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.75 });
      if (result.canceled) return;
      const asset = result.assets[0];
      const mime = asset.mimeType || (/\.png$/i.test(asset.uri) ? 'image/png' : 'image/jpeg');
      if (!['image/jpeg', 'image/png'].includes(mime)) throw new Error('Gunakan foto JPG atau PNG.');
      if ((asset.fileSize ?? asset.file?.size) > photoLimit) throw new Error('Ukuran foto maksimal 2 MB.');
      setPhoto({ ...asset, mime });
      setRemovePhoto(false);
      setSaved(false);
    } catch (failure) {
      setError(failure.message || 'Foto tidak dapat dipilih.');
    } finally {
      locked.current = false;
      setPicking(false);
    }
  };

  const submit = async () => {
    if (locked.current || !dirty || bioTooLong) return;
    locked.current = true;
    setSaving(true);
    setError('');
    setSaved(false);
    Keyboard.dismiss();
    try {
      const form = new FormData();
      if (bioChanged) form.append('biodata', bio.trim());
      if (removePhoto) form.append('removePhoto', 'true');
      if (photo) {
        form.append('photo', photo.file || { uri: photo.uri, type: photo.mime, name: photo.mime === 'image/png' ? 'profil.png' : 'profil.jpg' });
      }
      const updated = await save(form);
      if (!updated) return;
      const value = updated.profile.biodata || '';
      setOriginalBio(value);
      setBio(value);
      setPhoto(null);
      setRemovePhoto(false);
      setSaved(true);
      showToast('Perubahan profil tersimpan.', { tone: 'success' });
    } catch (failure) {
      setError(failure.message || 'Profil belum dapat disimpan. Coba lagi.');
    } finally {
      locked.current = false;
      setSaving(false);
    }
  };

  return <FormScreen title="Edit profil" onBack={() => navigation.goBack()} backDisabled={busy}>
    <View style={styles.photoSection}>
      <StudentAvatar size={76} previewUri={photo?.uri} showStored={!removePhoto} />
      <View style={styles.photoCopy}>
        <PrimaryButton title={photo || (profile?.photo_revision && !removePhoto) ? 'Ganti foto' : 'Pilih foto'}
          variant="secondary" onPress={pick} loading={picking} disabled={saving} />
        <Text style={styles.caption}>JPG atau PNG, maksimal 2 MB.</Text>
      </View>
    </View>
    {photo || removePhoto || profile?.photo_revision ? <Pressable accessibilityRole="button" disabled={busy}
      onPress={() => {
        setSaved(false);
        setError('');
        if (photo) setPhoto(null);
        else setRemovePhoto(value => !value);
      }} style={styles.photoAction}>
      <Text style={styles.link}>{photo ? 'Batal ganti foto' : removePhoto ? 'Batal hapus foto' : 'Hapus foto'}</Text>
    </Pressable> : null}
    <CustomInput label="Biodata" value={bio} onChangeText={value => { setBio(value); setSaved(false); }}
      autoCapitalize="sentences" multiline editable={!busy} maxLength={Math.max(originalBio.length, bioLimit)}
      placeholder="Ceritakan minat atau keterampilanmu."
      error={bioTooLong ? 'Biodata maksimal 500 karakter.' : undefined}
      helperText={bio.length + ' / ' + bioLimit + ' karakter'} />
    {error ? <Text accessibilityLiveRegion="polite" style={styles.error}>{error}</Text> : null}
    {saved ? <Text accessibilityLiveRegion="polite" style={styles.success}>Perubahan profil tersimpan.</Text> : null}
    <PrimaryButton title="Simpan perubahan" onPress={submit} loading={saving} disabled={picking || (!saving && (!dirty || bioTooLong))} />
  </FormScreen>;
}

const styles = StyleSheet.create({
  photoSection: { ...surfaces.tint, flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  photoCopy: { flex: 1, gap: spacing.sm },
  caption: typography.bodySmall,
  photoAction: { minHeight: 44, alignSelf: 'flex-start', justifyContent: 'center' },
  link: { ...typography.control, color: colors.primary },
  error: { ...typography.bodyMedium, color: colors.dangerText },
  success: { ...typography.bodyMedium, color: colors.successText },
});
