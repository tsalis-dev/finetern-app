import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Keyboard, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { usePreventRemove } from '@react-navigation/native';
import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import api from '../../api/axiosClient';
import AppIcon from '../../components/common/AppIcon';
import FormScreen from '../../components/common/FormScreen';
import CustomInput from '../../components/common/CustomInput';
import PrimaryButton from '../../components/common/PrimaryButton';
import { canEditPortfolio, portfolioAttachment, validatePortfolio } from '../../utils/portfolio';
import { colors, spacing, borderRadius } from '../../utils/theme';

export default function PortfolioFormScreen({ route, navigation }) {
  const { id, suggestedTitle = '', skillId = null } = route.params || {};
  const [values, setValues] = useState({ title: suggestedTitle, deskripsi: '', skillId, projectUrl: '' });
  const [baseline, setBaseline] = useState(null);
  const [original, setOriginal] = useState(null);
  const [skills, setSkills] = useState([]);
  const [query, setQuery] = useState('');
  const [picker, setPicker] = useState(false);
  const [asset, setAsset] = useState(null);
  const [loading, setLoading] = useState(true);
  const [picking, setPicking] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [conflict, setConflict] = useState(false);
  const generation = useRef(0);
  const locked = useRef(false);
  const submitted = useRef(false);

  const load = useCallback(async () => {
    const current = ++generation.current;
    setError('');
    setLoading(true);
    try {
      const [dictionary, project] = await Promise.all([
        api.get('/portfolios/skills'),
        id ? api.get('/portfolios/' + id) : Promise.resolve(null),
      ]);
      if (current !== generation.current) return;
      const item = project?.data;
      const next = item
        ? { title: item.title, deskripsi: item.deskripsi || '', skillId: item.skill_id, projectUrl: item.project_url || '' }
        : { title: suggestedTitle, deskripsi: '', skillId, projectUrl: '' };
      setSkills(dictionary.data);
      setOriginal(item || null);
      setValues(next);
      setBaseline(next);
      setAsset(null);
      setConflict(false);
    } catch (failure) {
      if (current === generation.current) setError(failure.message);
    } finally {
      if (current === generation.current) setLoading(false);
    }
  }, [id, skillId, suggestedTitle]);
  useEffect(() => {
    load();
    return () => { generation.current++; };
  }, [load]);

  const dirty = Boolean(asset || (baseline && Object.keys(baseline).some(field => baseline[field] !== values[field])));
  const busy = loading || picking || saving;
  const editable = Boolean(baseline) && (!id || canEditPortfolio(original));
  usePreventRemove(dirty || saving, ({ data }) => {
    if (submitted.current) {
      navigation.dispatch(data.action);
      return;
    }
    if (saving) return;
    Alert.alert('Buang isian karya?', 'Perubahan dan berkas yang belum dikirim akan dibuang.', [
      { text: 'Lanjut mengisi', style: 'cancel' },
      { text: 'Buang isian', style: 'destructive', onPress: () => navigation.dispatch(data.action) },
    ]);
  });

  const choose = async photo => {
    if (locked.current || busy) return;
    locked.current = true;
    Keyboard.dismiss();
    setPicking(true);
    setError('');
    try {
      const result = photo
        ? await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.85 })
        : await DocumentPicker.getDocumentAsync({ type: ['application/pdf', 'image/png', 'image/jpeg'], multiple: false, copyToCacheDirectory: true });
      if (!result.canceled) setAsset(portfolioAttachment(result.assets[0]));
    } catch (failure) {
      setError(failure.message || 'Pemilih berkas tidak dapat dibuka.');
    } finally {
      locked.current = false;
      setPicking(false);
    }
  };

  const submit = async () => {
    if (locked.current || busy || conflict || !editable) return;
    Keyboard.dismiss();
    setError('');
    let checked;
    try { checked = validatePortfolio(values, Boolean(asset || original?.has_evidence)); }
    catch (failure) { setError(failure.message); return; }

    locked.current = true;
    setSaving(true);
    try {
      const form = new FormData();
      for (const [key, value] of Object.entries(checked)) form.append(key, String(value));
      if (id) form.append('version', String(original.revision_number));
      if (asset) form.append('file', asset.file || { uri: asset.uri, name: asset.name, type: asset.mimeType });
      const options = { headers: { 'Content-Type': 'multipart/form-data' } };
      const response = id ? await api.patch('/portfolios/' + id, form, options) : await api.post('/portfolios', form, options);
      submitted.current = true;
      if (id) navigation.goBack();
      else navigation.replace('PortfolioDetail', { id: response.data.id });
    } catch (failure) {
      setError(failure.message);
      if (failure.status === 409) setConflict(true);
    } finally {
      locked.current = false;
      setSaving(false);
    }
  };

  const reloadVersion = () => Alert.alert('Muat versi terbaru?', 'Isian dan berkas yang belum dikirim akan diganti dengan versi terbaru dari server.', [
    { text: 'Lanjut mengisi', style: 'cancel' },
    { text: 'Muat versi', onPress: load },
  ]);
  const selectedSkill = skills.find(skill => skill.id === values.skillId);
  const skillFilter = query.trim().toLowerCase();
  const uploadAction = asset || original?.has_evidence ? 'Ganti' : 'Pilih';
  const update = (field, value) => setValues(current => ({ ...current, [field]: value }));

  return <FormScreen onBack={() => navigation.goBack()} backDisabled={picking || saving}
    title={id ? 'Perbaiki karya' : 'Ajukan karya'}>
    {!baseline && loading ? <ActivityIndicator accessibilityLabel="Memuat formulir karya" color={colors.primary} /> : null}
    {!baseline && error ? <View style={styles.section}>
      <Text accessibilityLiveRegion="polite" style={styles.error}>{error}</Text>
      <PrimaryButton title="Muat ulang formulir" variant="secondary" onPress={load} />
    </View> : null}
    {baseline && !editable ? <Text style={styles.body}>Karya ini sudah diperiksa dan tidak bisa diubah. Buka rincian untuk melihat hasil dan catatan guru.</Text> : null}

    {editable ? <>
      {original?.catatan_guru ? <View style={styles.note}>
        <Text accessibilityRole="header" style={styles.heading}>Catatan guru</Text>
        <Text selectable style={styles.body}>{original.catatan_guru}</Text>
      </View> : null}

      <View style={styles.section}>
        <Text accessibilityRole="header" style={styles.heading}>Tentang karya</Text>
        <CustomInput label="Judul karya" placeholder="Misalnya, Katalog produk untuk koperasi" value={values.title}
          onChangeText={value => update('title', value)} maxLength={150} editable={!busy} />
        <CustomInput label="Apa yang kamu buat dan apa peranmu?" value={values.deskripsi}
          placeholder="Ceritakan bagian yang kamu kerjakan dan hasilnya." onChangeText={value => update('deskripsi', value)}
          multiline maxLength={5000} editable={!busy} />
        <Text style={styles.fieldLabel}>Keterampilan yang ditunjukkan</Text>
        <PrimaryButton title={selectedSkill ? `Ganti keterampilan · ${selectedSkill.nama_skill}` : 'Pilih keterampilan'}
          variant="outline" disabled={busy} onPress={() => { Keyboard.dismiss(); setQuery(''); setPicker(true); }} />
      </View>

      <View style={styles.section}>
        <Text accessibilityRole="header" style={styles.heading}>Bukti karya</Text>
        <Text style={styles.body}>Sertakan foto, PDF, atau tautan yang bisa diperiksa guru. Ukuran berkas maksimal 5 MB.</Text>
        {asset ? <View style={styles.attachment}>
          <AppIcon name="folder" size={20} />
          <View style={styles.copy}>
            <Text style={styles.fieldLabel}>Berkas dipilih</Text>
            <Text accessibilityLiveRegion="polite" style={styles.body}>{asset.name}</Text>
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel="Batalkan pilihan berkas" disabled={busy}
            onPress={() => setAsset(null)} style={styles.clear}><AppIcon name="close" size={20} /></Pressable>
        </View> : original?.has_evidence ? <Text accessibilityLiveRegion="polite" style={styles.caption}>Berkas tersimpan akan dipakai jika tidak diganti.</Text> : null}
        <View style={styles.uploadButtons}>
          <PrimaryButton title={uploadAction + ' foto'} variant="secondary" style={styles.uploadButton} onPress={() => choose(true)} disabled={busy} />
          <PrimaryButton title={uploadAction + ' berkas'} variant="secondary" style={styles.uploadButton} onPress={() => choose(false)} disabled={busy} />
        </View>
        <CustomInput label="Tautan proyek (opsional jika ada berkas)" value={values.projectUrl}
          placeholder="https://" onChangeText={value => update('projectUrl', value)} keyboardType="url" maxLength={255} editable={!busy} />
      </View>

      <View style={styles.section}>
        {error ? <Text accessibilityLiveRegion="polite" style={styles.error}>{error}</Text> : null}
        {conflict ? <PrimaryButton title="Muat versi terbaru" variant="outline" disabled={busy} onPress={reloadVersion} /> : null}
        <PrimaryButton title={id ? 'Kirim versi ini untuk diperiksa' : 'Ajukan untuk diperiksa guru'} onPress={submit}
          loading={saving} disabled={loading || picking || conflict} />
      </View>
    </> : null}

    <Modal visible={picker} animationType="slide" onRequestClose={() => setPicker(false)}>
      <SafeAreaView style={styles.modal}>
        <Text accessibilityRole="header" style={styles.heading}>Pilih keterampilan</Text>
        <CustomInput label="Cari nama atau kategori" value={query} onChangeText={setQuery} />
        <FlatList data={skills.filter(skill => (skill.nama_skill + ' ' + skill.kategori).toLowerCase().includes(skillFilter))}
          keyExtractor={item => String(item.id)} keyboardShouldPersistTaps="handled"
          ListEmptyComponent={<Text style={styles.body}>Keterampilan belum ditemukan.</Text>}
          renderItem={({ item }) => <Pressable accessibilityRole="button" accessibilityState={{ selected: values.skillId === item.id }}
            style={styles.option} onPress={() => { update('skillId', item.id); setPicker(false); }}>
            <View style={styles.copy}><Text style={styles.fieldLabel}>{item.nama_skill}</Text><Text style={styles.body}>{item.kategori}</Text></View>
            {values.skillId === item.id ? <AppIcon name="check" size={20} /> : null}
          </Pressable>} />
        <PrimaryButton title="Tutup" variant="secondary" onPress={() => setPicker(false)} />
      </SafeAreaView>
    </Modal>
  </FormScreen>;
}

const styles = StyleSheet.create({
  section: { gap: spacing.md },
  heading: { color: colors.textPrimary, fontWeight: '700', fontSize: 18, lineHeight: 25 },
  fieldLabel: { color: colors.textPrimary, fontWeight: '600', fontSize: 14, lineHeight: 20 },
  body: { color: colors.textSecondary, fontSize: 14, lineHeight: 22 },
  caption: { color: colors.textMuted, fontSize: 13, lineHeight: 21 },
  error: { color: colors.primaryDark, lineHeight: 22 },
  note: { backgroundColor: colors.primaryLight, borderRadius: borderRadius.md, padding: spacing.md, gap: spacing.sm },
  attachment: { flexDirection: 'row', gap: spacing.sm, alignItems: 'center', paddingLeft: spacing.sm, backgroundColor: colors.surfaceElevated, borderRadius: borderRadius.sm },
  clear: { width: 44, minHeight: 44, justifyContent: 'center', alignItems: 'center' },
  copy: { flex: 1, minWidth: 0 },
  uploadButtons: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  uploadButton: { flexGrow: 1, flexBasis: 120 },
  modal: { flex: 1, padding: spacing.lg, gap: spacing.md, backgroundColor: colors.background },
  option: { flexDirection: 'row', alignItems: 'center', minHeight: 56, gap: spacing.sm, paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.border },
});
