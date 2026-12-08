import React, { useEffect, useState, useCallback, useRef } from 'react';
import { ActivityIndicator, Text, View, Pressable, Alert, StyleSheet } from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import api from '../../api/axiosClient';
import AppIcon from '../../components/common/AppIcon';
import FormScreen from '../../components/common/FormScreen';
import EvidencePreviewModal from '../../components/common/EvidencePreviewModal';
import SectionTabs from '../../components/common/SectionTabs';
import CustomInput from '../../components/common/CustomInput';
import PrimaryButton from '../../components/common/PrimaryButton';
import { useAuthStore } from '../../store/useAuthStore';
import { openVerificationEvidence } from '../../utils/portfolioEvidence';
import { statusLabels } from './VerificationStatusScreen';
import { borderRadius, colors, spacing, surfaces, typography } from '../../utils/theme';

const reviewTabs = [['identity', 'Identitas'], ['decision', 'Keputusan']];
const requestKinds = { student: 'Siswa', teacher: 'Guru', school: 'Institusi sekolah', industry: 'Institusi industri' };
const reviewGuidance = {
  student: 'Cocokkan nama, kelas, dan data siswa dengan catatan sekolah.',
  teacher: 'Pastikan pengaju tercatat sebagai guru di sekolah yang dipilih.',
  school: 'Periksa identitas sekolah dan kewenangan perwakilannya.',
  industry: 'Periksa identitas industri dan kewenangan perwakilannya.',
};
const decisions = [
  ['approved', 'Setujui pengajuan', 'Pengajuan ini dinyatakan lolos verifikasi.'],
  ['needs_revision', 'Minta perbaikan', 'Pengaju dapat memperbaiki data sesuai catatan lalu mengirim ulang.'],
  ['rejected', 'Tolak pengajuan', 'Pengajuan ditutup dan pengaju dapat membaca alasannya.'],
];
const eventLabels = { ...statusLabels, submitted: 'Diajukan', resubmitted: 'Diajukan ulang', suspended: 'Akses dinonaktifkan', reactivated: 'Akses diaktifkan kembali' };
const editFields = {
  student: [['jurusan', 'Jurusan'], ['kelas', 'Kelas'], ['nisn', 'NISN (opsional)']],
  school: [['schoolName', 'Nama sekolah'], ['npsn', 'NPSN'], ['alamat', 'Alamat sekolah'], ['contactPhone', 'Telepon perwakilan']],
  industry: [['companyName', 'Nama industri'], ['sektor', 'Sektor'], ['kota', 'Kota'], ['nomorRegistrasi', 'Nomor registrasi'], ['contactPhone', 'Telepon perwakilan']],
};

export default function VerificationDetailScreen({ route, navigation }) {
  const id = route.params.id;
  const userId = useAuthStore(state => state.user?.id);
  const profileName = useAuthStore(state => state.user?.profile?.nama_lengkap);
  const refresh = useAuthStore(state => state.refreshProfile);
  const [data, setData] = useState(null);
  const [values, setValues] = useState({});
  const [draft, setDraft] = useState(null);
  const [section, setSection] = useState('identity');
  const [showHistory, setShowHistory] = useState(false);
  const [preview, setPreview] = useState(null);
  const [savedNote, setSavedNote] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const generation = useRef(0);
  const locked = useRef(false);

  const load = useCallback(async (resetValues = true) => {
    const request = ++generation.current;
    setLoading(true);
    setError('');
    try {
      const { data: current } = await api.get('/verification/' + id);
      if (request !== generation.current) return;
      setData(current);
      setSavedNote('');
      if (resetValues && current.applicant_user_id === userId) {
        const snapshot = [...current.history].reverse().find(item => item.submission_snapshot?.nama)?.submission_snapshot || {};
        setValues({ nama: current.teacher_name || current.student_name || snapshot.nama || profileName || '',
          jurusan: current.student_major || '', kelas: current.student_class || '', nisn: current.student_nisn || '',
          schoolName: current.nama_sekolah || '', npsn: current.npsn || '', alamat: current.school_address || '',
          companyName: current.nama_industri || '', sektor: current.sektor_industri || '', kota: current.kota_domisili || '',
          nomorRegistrasi: current.nomor_registrasi || '', contactPhone: snapshot.contactPhone || '' });
      }
    } catch (failure) {
      if (request === generation.current) {
        if ([403, 404].includes(failure.status)) setData(null);
        setError(failure.message);
      }
    } finally {
      if (request === generation.current) setLoading(false);
    }
  }, [id, userId, profileName]);

  useEffect(() => { load(); return () => { generation.current++; }; }, [load]);

  const run = async task => {
    if (locked.current || loading) return;
    locked.current = true;
    setBusy(true);
    setError('');
    setMessage('');
    try { await task(); }
    catch (failure) { setError(failure.message); }
    finally { locked.current = false; setBusy(false); }
  };

  const upload = () => run(async () => {
    const result = await DocumentPicker.getDocumentAsync({ type: ['application/pdf', 'image/png', 'image/jpeg'], copyToCacheDirectory: true, multiple: false });
    if (result.canceled) return;
    const asset = result.assets[0];
    if (asset.size > 5 * 1024 * 1024) throw new Error('Berkas maksimal 5 MB.');
    const form = new FormData();
    form.append('file', asset.file || { uri: asset.uri, name: asset.name, type: asset.mimeType || 'application/octet-stream' });
    await api.post('/verification/' + id + '/evidence', form, { headers: { 'Content-Type': 'multipart/form-data' }, timeout: 60000 });
    setData(current => ({ ...current, has_evidence: true }));
    setMessage('Bukti berhasil diunggah.');
    await refresh();
    await load(false);
  });

  const disabled = loading || busy;
  const own = data?.applicant_user_id === userId;
  const editable = own && ['pending', 'needs_revision'].includes(data?.status);
  const institutional = ['school', 'industry'].includes(data?.kind);
  const canReview = Boolean(data?.can_review && data.status === 'pending');
  const eventId = Number(data?.review_event_id ?? data?.history.at(-1)?.id ?? 0);
  const reviewing = canReview && section === 'decision' && draft?.eventId === eventId;

  const changeSection = next => {
    if (disabled || (next === 'decision' && !canReview)) return;
    if (next === 'decision' && draft?.eventId !== eventId) setDraft({ eventId, status: '', note: '' });
    setSection(next);
    setError('');
  };

  const decide = () => {
    if (!reviewing || disabled || locked.current || !draft.status) return;
    const note = draft.note.trim();
    if (!note) { setError('Isi catatan pemeriksaan untuk pengaju.'); return; }
    const body = { status: draft.status, note, expectedEventId: draft.eventId };
    const [, , impact] = decisions.find(([status]) => status === draft.status);
    Alert.alert('Simpan keputusan?', `${data.title} · ${requestKinds[data.kind]}\n${statusLabels[draft.status]}\n\n${impact}`, [
      { text: 'Batal', style: 'cancel' },
      { text: 'Simpan', onPress: () => run(async () => {
        let response;
        try {
          response = await api.post('/verification/' + id + '/review', body);
        } catch (failure) {
          if ([403, 404, 409].includes(failure.status)) {
            setData(current => failure.status === 409 && current ? { ...current, can_review: false } : null);
            setDraft(null);
            setSection('identity');
          }
          throw failure;
        }
        setData(current => ({ ...current, status: response.data.status, can_review: false }));
        setSavedNote(note);
        setDraft(null);
        setSection('identity');
        setMessage('Keputusan verifikasi tersimpan.');
        await load();
      }) },
    ]);
  };

  const identity = data ? [
    ['Email', data.applicant_email],
    ...(data.related_school ? [['Sekolah', data.related_school]] : []),
    ...(data.kind === 'student' ? [['Jurusan', data.student_major], ['Kelas', data.student_class], ['NISN', data.student_nisn]] : []),
    ...(data.kind === 'school' ? [['NPSN', data.npsn], ['Alamat sekolah', data.school_address]] : []),
    ...(data.kind === 'industry' ? [['Sektor', data.sektor_industri], ['Kota', data.kota_domisili], ['Nomor registrasi', data.nomor_registrasi]] : []),
  ] : [];
  const history = data ? [...data.history].reverse() : [];
  const lastNote = data?.status !== 'pending' ? savedNote || history.find(item => item.action === data?.status)?.note : '';
  const fields = [['nama', 'Nama lengkap'], ...(editFields[data?.kind] || [])];

  return <FormScreen key={reviewing ? 'decision' : 'identity'} onBack={() => navigation.goBack()} backDisabled={busy}
    title={reviewing ? 'Keputusan verifikasi' : data?.title || 'Rincian pengajuan'}
    subtitle={data ? reviewing ? `${data.title} · ${requestKinds[data.kind]}` : requestKinds[data.kind] : undefined}>
    {!data && loading ? <ActivityIndicator accessibilityLabel="Memuat pengajuan" color={colors.primary} /> : null}
    {error && !reviewing ? <View style={styles.group}>
      <Text accessibilityLiveRegion="polite" style={styles.error}>{error}</Text>
      <PrimaryButton title="Muat ulang rincian" variant="secondary" onPress={() => load()} loading={loading} disabled={busy} />
    </View> : null}
    {message ? <Text accessibilityLiveRegion="polite" style={styles.success}>{message}</Text> : null}

    {data && !reviewing ? <View style={styles.status}>
      <Text style={styles.caption}>Status pengajuan</Text>
      <Text accessibilityRole="header" style={styles.heading}>{statusLabels[data.status]}</Text>
      {lastNote ? <>
        <Text style={styles.caption}>Catatan pemeriksa</Text>
        <Text selectable style={styles.body}>{lastNote}</Text>
      </> : null}
    </View> : null}
    {canReview ? <View style={styles.tabs}>
      <SectionTabs choices={reviewTabs} value={reviewing ? 'decision' : 'identity'} onChange={changeSection} />
    </View> : null}

    {reviewing ? <View style={styles.group}>
      <Text accessibilityRole="header" style={styles.heading}>Pilih keputusan</Text>
      <View style={styles.rows}>
        {decisions.map(([status, title, impact]) => <Pressable key={status} accessibilityRole="radio"
          accessibilityState={{ checked: draft.status === status, disabled }} disabled={disabled}
          onPress={() => { setDraft(current => ({ ...current, status })); setError(''); }}
          style={[styles.decision, draft.status === status && styles.active]}>
          <View style={[styles.radio, draft.status === status && styles.radioActive]}>
            {draft.status === status ? <AppIcon name="check" size={15} color={colors.white} /> : null}
          </View>
          <View style={styles.copy}><Text style={styles.label}>{title}</Text><Text style={styles.caption}>{impact}</Text></View>
        </Pressable>)}
      </View>
      {draft.status ? <>
        <CustomInput label="Catatan untuk pengaju (wajib)" value={draft.note}
          onChangeText={note => setDraft(current => ({ ...current, note }))} autoCapitalize="sentences" multiline maxLength={2000} editable={!disabled} />
        {error ? <Text accessibilityLiveRegion="polite" style={styles.error}>{error}</Text> : null}
        <PrimaryButton title="Simpan keputusan" onPress={decide} loading={busy} disabled={loading} />
      </> : null}
    </View> : data ? <>
      <View style={styles.group}>
        <Text accessibilityRole="header" style={styles.heading}>Data pengajuan</Text>
        {canReview ? <Text style={styles.body}>{reviewGuidance[data.kind]}</Text> : null}
        <View style={styles.rows}>
          {identity.map(([label, value]) => <View key={label} style={styles.field}>
            <Text style={styles.caption}>{label}</Text>
            <Text selectable style={styles.label}>{value || 'Belum diisi'}</Text>
          </View>)}
        </View>
        {institutional ? <Text style={styles.body}>{data.has_evidence ? 'Bukti institusi sudah diunggah.' : 'Bukti institusi belum diunggah.'}</Text> : null}
        {institutional && data.has_evidence ? <PrimaryButton title="Lihat bukti yang diunggah" variant="secondary" disabled={disabled}
          onPress={() => run(() => openVerificationEvidence(id, data.evidence_type, image => setPreview({ ...image, title: 'Bukti institusi' })))} /> : null}
      </View>

      {canReview ? <PrimaryButton title="Periksa pengajuan" onPress={() => changeSection('decision')} disabled={disabled} /> : null}
      {editable ? <View style={styles.group}>
        <Text accessibilityRole="header" style={styles.heading}>Lengkapi atau perbaiki data</Text>
        {fields.map(([key, label]) => <CustomInput key={key} label={label} value={values[key] || ''} editable={!disabled}
          onChangeText={value => setValues(current => ({ ...current, [key]: value }))} />)}
        {institutional ? <>
          <Text style={styles.body}>Lampirkan bukti identitas institusi dan kewenangan sebagai perwakilan. Gunakan PDF, JPG, atau PNG dengan ukuran maksimal 5 MB.</Text>
          <PrimaryButton title="Unggah atau ganti bukti" variant="secondary" onPress={upload} disabled={disabled} />
        </> : null}
        <PrimaryButton title="Simpan dan ajukan pemeriksaan" loading={busy} disabled={loading} onPress={() => run(async () => {
          await api.patch('/verification/' + id + '/resubmit', values);
          setMessage('Pengajuan diperbarui.');
          await refresh();
          await load();
        })} />
      </View> : null}

      <View style={styles.history}>
        <Pressable accessibilityRole="button" accessibilityState={{ expanded: showHistory }} onPress={() => setShowHistory(value => !value)} style={styles.toggle}>
          <View style={styles.copy}><Text style={styles.label}>Riwayat pengajuan</Text><Text style={styles.caption}>{history.length} aktivitas</Text></View>
          <View style={showHistory ? styles.expanded : undefined}><AppIcon name="next" size={19} /></View>
        </Pressable>
        {showHistory && !history.length ? <Text style={styles.caption}>Belum ada riwayat pengajuan.</Text> : null}
        {showHistory ? history.map(item => <View key={item.id} style={styles.field}>
          <Text style={styles.label}>{eventLabels[item.action]}</Text>
          <Text style={styles.caption}>{new Date(item.created_at).toLocaleString('id-ID')}</Text>
          {item.note ? <Text selectable style={styles.body}>{item.note}</Text> : null}
        </View>) : null}
      </View>
      {!error ? <PrimaryButton title="Muat ulang rincian" variant="secondary" onPress={() => load()} loading={loading} disabled={busy} /> : null}
    </> : null}
    {preview ? <EvidencePreviewModal preview={preview} onClose={() => setPreview(null)} /> : null}
  </FormScreen>;
}

const styles = StyleSheet.create({
  group: { gap: spacing.md },
  status: { ...surfaces.tint, gap: spacing.xs },
  heading: { ...typography.titleSmall, fontWeight: '700' },
  label: typography.control,
  body: typography.bodyMedium,
  caption: typography.bodySmall,
  tabs: { marginHorizontal: -spacing.lg },
  rows: { ...surfaces.card, paddingVertical: spacing.xs },
  field: { paddingVertical: spacing.sm, gap: spacing.xs, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.border },
  decision: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, minHeight: 48, paddingVertical: spacing.sm, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.border },
  active: { backgroundColor: colors.primaryLight, borderRadius: borderRadius.md },
  radio: { width: 24, height: 24, borderRadius: 12, borderWidth: 1, borderColor: colors.textMuted, alignItems: 'center', justifyContent: 'center' },
  radioActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  copy: { flex: 1, gap: spacing.xs },
  history: { ...surfaces.card, paddingVertical: spacing.xs },
  toggle: { flexDirection: 'row', alignItems: 'center', minHeight: 60, paddingVertical: spacing.sm },
  expanded: { transform: [{ rotate: '90deg' }] },
  error: { ...typography.bodyMedium, color: colors.dangerText },
  success: { ...typography.bodyMedium, color: colors.successText },
});
