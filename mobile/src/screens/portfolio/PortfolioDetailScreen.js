import React, { useCallback, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import api from '../../api/axiosClient';
import AppIcon from '../../components/common/AppIcon';
import FormScreen from '../../components/common/FormScreen';
import PrimaryButton from '../../components/common/PrimaryButton';
import CustomInput from '../../components/common/CustomInput';
import SectionTabs from '../../components/common/SectionTabs';
import { useAuthStore } from '../../store/useAuthStore';
import { canEditPortfolio, portfolioStatuses, reviewPayload } from '../../utils/portfolio';
import { openPortfolioEvidence } from '../../utils/portfolioEvidence';
import { colors, spacing, borderRadius } from '../../utils/theme';

const actions = { submitted: 'Diajukan', resubmitted: 'Diajukan ulang', legacy_imported: 'Data lama', ...portfolioStatuses };
const studentGuidance = {
  pending: 'Guru belum memberi keputusan untuk versi ini.',
  approved: 'Guru sudah menilai keterampilan dari karya ini.',
  revision: 'Baca permintaan guru, lalu kirim versi yang sudah diperbaiki.',
  rejected: 'Baca catatan guru sebelum mengajukan karya berikutnya.',
};
const reviewTabs = [['evidence', 'Bukti karya'], ['review', 'Penilaian']];
const decisions = [
  ['approved', 'Setujui karya', 'Nilai keterampilan dicatat berdasarkan bukti karya.'],
  ['revision', 'Minta perbaikan', 'Siswa bisa mengirim ulang karya setelah memperbaikinya.'],
  ['rejected', 'Tolak pengajuan', 'Pengajuan ini ditutup dan siswa dapat membaca alasannya.'],
];

export default function PortfolioDetailScreen({ route, navigation }) {
  const id = route.params.id;
  const own = useAuthStore(state => state.role === 'siswa');
  const [data, setData] = useState(null);
  const [section, setSection] = useState('evidence');
  const [draft, setDraft] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [showHistory, setShowHistory] = useState(false);
  const generation = useRef(0);
  const locked = useRef(false);

  const load = useCallback(async () => {
    const current = ++generation.current;
    setLoading(true);
    setError('');
    try {
      const response = await api.get('/portfolios/' + id);
      if (generation.current === current) setData(response.data);
    } catch (failure) {
      if (generation.current === current) {
        if ([403, 404].includes(failure.status)) setData(null);
        setError(failure.message);
      }
    } finally {
      if (generation.current === current) setLoading(false);
    }
  }, [id]);
  useFocusEffect(useCallback(() => {
    load();
    return () => { generation.current++; };
  }, [load]));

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
  const disabled = busy || loading;
  const reviewing = Boolean(data?.can_review && section === 'review' && draft?.version === data.revision_number);
  const changeSection = next => {
    if (disabled || (section === next && (next !== 'review' || reviewing))) return;
    setError('');
    if (next === 'review' && draft?.version !== data.revision_number) {
      setDraft({ version: data.revision_number, status: '', note: '', score: '' });
    }
    setSection(next);
  };

  const decide = () => {
    if (!reviewing || disabled || locked.current || !draft.status) return;
    let body;
    try { body = reviewPayload(draft.status, draft.note, draft.score, draft.version); }
    catch (failure) { setError(failure.message); return; }
    const [, , result] = decisions.find(([status]) => status === body.status);
    const scoreLabel = body.status === 'approved' ? ` · Nilai ${body.proficiency}/100` : '';
    Alert.alert('Simpan keputusan?', `Versi ${body.version} · ${portfolioStatuses[body.status]}${scoreLabel}\n\n${result}`, [
      { text: 'Batal', style: 'cancel' },
      { text: 'Simpan', onPress: () => run(async () => {
        let response;
        try {
          response = await api.post('/portfolios/' + id + '/review', body);
        } catch (failure) {
          if (navigation.isFocused() && [403, 404, 409].includes(failure.status)) {
            setSection('evidence');
            setDraft(null);
            setData(current => failure.status === 409 && current ? { ...current, can_review: false } : null);
          }
          throw failure;
        }
        if (!navigation.isFocused()) return;
        setData(current => ({ ...current, ...response.data, catatan_guru: body.note, can_review: false }));
        setMessage('Hasil pemeriksaan tersimpan.');
        setSection('evidence');
        setDraft(null);
        await load();
      }) },
    ]);
  };

  const edit = () => navigation.navigate('PortfolioForm', { id });
  const feedback = data?.catatan_guru ? <View style={styles.feedback}>
    <Text accessibilityRole="header" style={styles.heading}>Catatan guru</Text>
    <Text selectable style={styles.body}>{data.catatan_guru}</Text>
  </View> : null;

  return <FormScreen key={reviewing ? 'review' : 'evidence'} onBack={() => navigation.goBack()} backDisabled={busy}
    title={data?.title || 'Rincian karya'} subtitle={data && !own ? [data.nama_lengkap, data.kelas].filter(Boolean).join(' · ') : data?.nama_skill}
    header={reviewing ? <View style={styles.section}>
      <Text accessibilityRole="header" style={styles.reviewTitle}>Penilaian karya</Text>
      <Text numberOfLines={2} style={styles.choiceTitle}>{data.title}</Text>
      <Text style={styles.caption}>{data.nama_lengkap} · Versi {draft.version}</Text>
    </View> : undefined}>
    {!data && loading ? <ActivityIndicator accessibilityLabel="Memuat karya" color={colors.primary} /> : null}
    {error && !reviewing ? <>
      <Text accessibilityLiveRegion="polite" style={styles.error}>{error}</Text>
      {!own ? <PrimaryButton title="Coba muat ulang" variant="secondary" onPress={load} loading={loading} disabled={busy} /> : null}
    </> : null}
    {message ? <Text accessibilityLiveRegion="polite" style={styles.success}>{message}</Text> : null}

    {data ? <>
      {!reviewing ? <View style={own ? styles.status : styles.teacherStatus}>
        {!own ? <Text style={styles.skill}>{data.nama_skill}</Text> : null}
        <Text style={styles.caption}>{data.legacy ? 'Pengajuan lama' : `Versi ${data.revision_number}`}</Text>
        <Text accessibilityRole="header" style={styles.statusTitle}>{data.legacy ? 'Perlu diajukan ulang' : portfolioStatuses[data.status_verifikasi]}</Text>
        {data.assessed_proficiency != null ? <Text style={styles.grade}>Nilai keterampilan {data.assessed_proficiency}/100</Text> : null}
        {own ? <Text style={styles.body}>{data.legacy ? 'Lengkapi bukti karya agar guru bisa menilai keterampilanmu.' : studentGuidance[data.status_verifikasi]}</Text> : null}
        {own && canEditPortfolio(data) ? <PrimaryButton
          title={data.legacy ? 'Lengkapi karya' : data.status_verifikasi === 'pending' ? 'Ubah pengajuan' : 'Perbaiki karya'}
          onPress={edit} disabled={disabled} /> : null}
      </View> : null}
      {own ? feedback : null}
      {!own && data.can_review ? <View style={styles.tabs}>
        <SectionTabs choices={reviewTabs} value={reviewing ? 'review' : 'evidence'} onChange={changeSection} />
      </View> : null}

      {reviewing ? <View style={styles.review}>
        <Text accessibilityRole="header" style={styles.heading}>Pilih keputusan</Text>
        <View style={styles.choices}>
          {decisions.map(([status, label, detail]) => <Pressable key={status} accessibilityRole="radio"
            accessibilityState={{ checked: draft.status === status, disabled }} disabled={disabled}
            onPress={() => { setDraft(current => ({ ...current, status })); setError(''); }}
            style={[styles.choice, draft.status === status && styles.choiceActive]}>
            <View style={[styles.radio, draft.status === status && styles.radioActive]}>
              {draft.status === status ? <AppIcon name="check" size={15} color={colors.white} /> : null}
            </View>
            <View style={styles.copy}><Text style={styles.choiceTitle}>{label}</Text><Text style={styles.caption}>{detail}</Text></View>
          </Pressable>)}
        </View>
        {draft.status ? <>
          <CustomInput label="Catatan untuk siswa (wajib)" value={draft.note}
            onChangeText={note => setDraft(current => ({ ...current, note }))} multiline maxLength={2000} editable={!disabled} />
          {draft.status === 'approved' ? <CustomInput label="Nilai keterampilan (1–100)" value={draft.score}
            onChangeText={score => setDraft(current => ({ ...current, score }))} keyboardType="number-pad" maxLength={3} editable={!disabled} /> : null}
          {error ? <Text accessibilityLiveRegion="polite" style={styles.error}>{error}</Text> : null}
          <PrimaryButton title="Simpan keputusan" onPress={decide} loading={busy} disabled={loading} />
        </> : null}
      </View> : <>
        <View style={styles.section}>
          <Text accessibilityRole="header" style={styles.heading}>Bukti karya</Text>
          {!own && data.jurusan ? <Text style={styles.caption}>{data.jurusan}</Text> : null}
          <Text selectable style={styles.body}>{data.deskripsi || 'Belum ada penjelasan.'}</Text>
          {data.project_url ? <>
            <Text selectable style={styles.caption}>{data.project_url}</Text>
            <PrimaryButton title="Buka tautan proyek" variant="secondary" disabled={disabled}
              onPress={() => run(() => Linking.openURL(data.project_url))} />
          </> : null}
          {data.has_evidence ? <PrimaryButton title="Buka bukti berkas" variant="secondary" disabled={disabled}
            onPress={() => run(() => openPortfolioEvidence(id, data.evidence_type))} /> : null}
          {!data.has_evidence && !data.project_url ? <Text style={styles.caption}>Belum ada bukti yang bisa dibuka.</Text> : null}
          {data.assessed_proficiency != null && data.reviewer_email ? <Text style={styles.caption}>Penilai {data.reviewer_email}</Text> : null}
        </View>
        {!own ? feedback : null}

        {data.can_review ? <PrimaryButton title="Beri penilaian" onPress={() => changeSection('review')} disabled={disabled} /> : null}

        <View style={styles.history}>
          <Pressable accessibilityRole="button" accessibilityState={{ expanded: showHistory }}
            onPress={() => setShowHistory(value => !value)} style={styles.historyToggle}>
            <View style={styles.copy}><Text style={styles.heading}>Riwayat karya</Text><Text style={styles.caption}>{data.history.length} aktivitas</Text></View>
            <View style={showHistory ? styles.expandedArrow : undefined}><AppIcon name="next" size={20} /></View>
          </Pressable>
          {showHistory && data.history.length === 0 ? <Text style={styles.body}>Belum ada aktivitas yang tercatat.</Text> : null}
          {showHistory ? [...data.history].reverse().map(event => <View key={event.id} style={styles.event}>
            <Text style={styles.heading}>{actions[event.action] || event.action} · Versi {event.revision_number}</Text>
            <Text style={styles.caption}>{new Date(event.created_at).toLocaleString('id-ID')} · {event.actor_email}</Text>
            {event.note ? <Text style={styles.body}>{event.note}</Text> : null}
            {event.submission_snapshot.title ? <Text selectable style={styles.body}>
              {event.submission_snapshot.title}{'\n'}{event.submission_snapshot.deskripsi}{event.submission_snapshot.project_url ? '\n' + event.submission_snapshot.project_url : ''}
            </Text> : null}
            {event.submission_snapshot.proficiency != null ? <Text style={styles.body}>Nilai guru {event.submission_snapshot.proficiency}/100</Text> : null}
            {event.has_evidence ? <PrimaryButton title="Buka bukti versi ini" variant="outline"
              disabled={disabled} onPress={() => run(() => openPortfolioEvidence(id, event.evidence_type, event.id))} /> : null}
          </View>) : null}
        </View>
      </>}
    </> : null}
    {!reviewing && (own || !error) && (data || !loading) ? <PrimaryButton title={error ? 'Coba muat ulang' : 'Muat ulang karya'}
      variant="secondary" onPress={load} loading={loading} disabled={busy} /> : null}
  </FormScreen>;
}

const styles = StyleSheet.create({
  section: { gap: spacing.sm },
  status: { padding: spacing.md, borderRadius: borderRadius.lg, backgroundColor: colors.primaryLight, gap: spacing.sm },
  teacherStatus: { gap: spacing.xs, paddingLeft: spacing.sm, borderLeftWidth: 3, borderColor: colors.primary },
  skill: { color: colors.primaryDark, fontSize: 14, lineHeight: 20, fontWeight: '600' },
  statusTitle: { color: colors.textPrimary, fontSize: 20, lineHeight: 27, fontWeight: '700' },
  grade: { color: colors.successText, fontSize: 16, lineHeight: 23, fontWeight: '700' },
  feedback: { padding: spacing.md, borderRadius: borderRadius.md, backgroundColor: colors.surfaceElevated, gap: spacing.sm },
  tabs: { marginHorizontal: -spacing.lg },
  review: { gap: spacing.md },
  reviewTitle: { color: colors.textPrimary, fontSize: 27, lineHeight: 35, fontWeight: '700' },
  choices: { borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.border },
  choice: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, minHeight: 54, padding: spacing.sm, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.border },
  choiceActive: { backgroundColor: colors.primaryLight },
  choiceTitle: { color: colors.textPrimary, fontSize: 15, lineHeight: 22, fontWeight: '600' },
  radio: { width: 24, height: 24, borderRadius: 12, borderWidth: 1, borderColor: colors.textMuted, alignItems: 'center', justifyContent: 'center' },
  radioActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  body: { color: colors.textSecondary, fontSize: 14, lineHeight: 22 },
  caption: { color: colors.textMuted, fontSize: 13, lineHeight: 21 },
  heading: { color: colors.textPrimary, fontSize: 17, fontWeight: '700', lineHeight: 25 },
  history: { borderTopWidth: StyleSheet.hairlineWidth, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.border },
  historyToggle: { flexDirection: 'row', alignItems: 'center', minHeight: 60, paddingVertical: 10, gap: spacing.sm },
  copy: { flex: 1, gap: spacing.xs },
  expandedArrow: { transform: [{ rotate: '90deg' }] },
  event: { gap: spacing.sm, paddingVertical: spacing.md, borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.border },
  error: { color: colors.primaryDark, lineHeight: 22 },
  success: { color: colors.successText, lineHeight: 22 },
});
