import React, { useCallback, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import api from '../../api/axiosClient';
import { settleVacancyBookmarks, writeVacancyBookmark } from '../../api/vacancyBookmarks';
import { useAuthStore } from '../../store/useAuthStore';
import FormScreen from '../../components/common/FormScreen';
import PrimaryButton from '../../components/common/PrimaryButton';
import AppIcon from '../../components/common/AppIcon';
import VacancyBookmarkButton from '../../components/common/VacancyBookmarkButton';
import SkillMeter from '../../components/common/SkillMeter';
import { MatchRing } from '../../components/common/MatchRing';
import { SkeletonDetail } from '../../components/common/Skeleton';
import { showToast } from '../../store/useToastStore';
import { applicationPayload, firstSkillGap, formatAllowance, formatDeadline, vacancyStatus, workModes } from '../../utils/recruitment';
import { colors, spacing, surfaces, typography } from '../../utils/theme';

const explanations = {
  applied: 'Buka riwayat untuk melihat status lamaran dan catatan seleksi.',
  closed: 'Industri sudah menutup penerimaan lamaran untuk lowongan ini.',
  expired: 'Batas pengiriman lamaran untuk lowongan ini sudah lewat.',
  full: 'Seluruh tempat magang untuk lowongan ini sudah terisi.',
};

export default function VacancyDetailScreen({ route, navigation }) {
  const id = route.params.id;
  const role = useAuthStore(state => state.role);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [savingBookmark, setSavingBookmark] = useState(false);
  const [error, setError] = useState('');
  const [needsRefresh, setNeedsRefresh] = useState(false);
  const [showApplication, setShowApplication] = useState(false);
  const [consent, setConsent] = useState(false);
  const [showRequirements, setShowRequirements] = useState(false);
  const generation = useRef(0);
  const updating = useRef(false);

  const load = useCallback(async () => {
    const current = ++generation.current;
    setLoading(true);
    setError('');
    setConsent(false);
    setShowApplication(false);
    try {
      if (role === 'siswa') await settleVacancyBookmarks();
      if (current !== generation.current) return;
      const result = await api.get('/vacancies/' + id);
      if (current !== generation.current) return;
      setData(result.data);
      setNeedsRefresh(false);
    } catch (failure) {
      if (current === generation.current) setError(failure.message);
    } finally {
      if (current === generation.current) setLoading(false);
    }
  }, [id, role]);
  useFocusEffect(useCallback(() => {
    load();
    return () => { generation.current++; };
  }, [load]));

  const run = async task => {
    if (updating.current || loading) return;
    updating.current = true;
    setBusy(true);
    setError('');
    try {
      await task();
    } catch (failure) {
      setError(failure.message);
      if (failure.status === 409) {
        setNeedsRefresh(true);
        setConsent(false);
        setShowApplication(false);
      }
    } finally {
      updating.current = false;
      setBusy(false);
    }
  };

  const matching = data?.matching;
  const status = data ? vacancyStatus(data) : null;
  const requirements = matching?.requirements || data?.requirements || [];
  const gap = status?.kind === 'skills' ? firstSkillGap(requirements) : null;
  const canStudy = matching?.valid && ['ready', 'skills', 'full'].includes(status?.kind);
  const disabled = busy || loading || needsRefresh;
  const bookmark = () => run(async () => {
    setSavingBookmark(true);
    try {
      const bookmarked = await writeVacancyBookmark(id, !data.bookmarked);
      setData(current => ({ ...current, bookmarked }));
      showToast(bookmarked ? 'Lowongan disimpan ke Tersimpan.' : 'Dihapus dari daftar Tersimpan.', {
        tone: bookmarked ? 'success' : 'info',
        haptic: false,
      });
    } finally {
      setSavingBookmark(false);
    }
  });
  const learn = skillId => navigation.navigate('LearningTarget', { vacancyId: id, skillId });
  const apply = () => {
    if (status?.kind !== 'ready' || disabled || !consent) return;
    let body;
    try { body = applicationPayload(data.revision_number, consent); }
    catch (failure) { setError(failure.message); return; }
    Alert.alert('Kirim lamaran?', 'Profil dasar dan bukti karya yang relevan akan dibagikan kepada industri ini.', [
      { text: 'Kembali', style: 'cancel' },
      { text: 'Kirim lamaran', onPress: () => run(async () => {
        const result = await api.post('/vacancies/' + id + '/apply', body);
        showToast('Lamaran berhasil dikirim.', { tone: 'success' });
        if (navigation.isFocused()) navigation.replace('ApplicationDetail', { id: result.data.id });
      }) },
    ]);
  };
  const toggle = () => Alert.alert(data.status_aktif ? 'Tutup lowongan?' : 'Buka lowongan?',
    'Status ini mengatur penerimaan lamaran baru. Lamaran yang sudah masuk tetap dapat diproses.', [
      { text: 'Batal', style: 'cancel' },
      { text: 'Simpan', onPress: () => run(async () => {
        const result = await api.patch('/vacancies/' + id + '/activity', { active: !data.status_aktif, version: data.revision_number });
        showToast(result.data.status_aktif ? 'Lowongan dibuka kembali.' : 'Lowongan ditutup.', { tone: 'success' });
        if (navigation.isFocused()) setData(current => ({ ...current, ...result.data }));
      }) },
    ]);

  return <FormScreen title={data?.title || 'Rincian lowongan'} subtitle={data?.nama_industri}
    onBack={() => navigation.goBack()} backDisabled={busy}
    headerAction={data && role === 'siswa' ? <VacancyBookmarkButton title={data.title} bookmarked={data.bookmarked ?? false}
      busy={savingBookmark} disabled={busy || loading || needsRefresh} onPress={bookmark} showLabel /> : undefined}>
    {!data && loading ? <SkeletonDetail label="Memuat rincian lowongan" /> : null}
    {error ? <View style={styles.section}>
      <Text accessibilityLiveRegion="polite" style={styles.error}>{error}</Text>
      {(!data || needsRefresh) ? <PrimaryButton title="Muat ulang rincian" variant="secondary" onPress={load} loading={loading} /> : null}
    </View> : null}

    {data ? <>
      <View style={styles.facts}>
        <View style={styles.fact}>
          <AppIcon name="pin" size={17} />
          <Text style={styles.body}>{data.lokasi || data.kota_domisili || 'Lokasi belum dicantumkan'} · {workModes[data.tipe_kerja] || 'Sistem kerja belum dicantumkan'}</Text>
        </View>
        <View style={styles.fact}>
          <AppIcon name="clock" size={17} />
          <Text style={styles.body}>{data.tenggat_waktu ? `Tenggat ${formatDeadline(data.tenggat_waktu)} (WIB)` : 'Tenggat belum dicantumkan'} · {data.remaining_quota} tempat tersisa</Text>
        </View>
        <Text style={styles.allowance}>{formatAllowance(data.uang_saku)}</Text>
      </View>

      {matching ? <View style={styles.status}>
        <View style={styles.matchOverview}>
          {matching.valid ? <MatchRing rate={matching.match_rate} eligible={matching.can_apply} /> : null}
          <View style={styles.matchCopy}>
            <View style={styles.statusHeader}>
              <AppIcon name={status.icon} size={20} color={status.tone === 'success' ? colors.successText : colors.primary} />
              <Text accessibilityRole="header" style={styles.statusTitle}>{status.label}</Text>
            </View>
            <Text style={styles.body}>{explanations[status.kind] || matching.reason}</Text>
            {matching.valid ? <Text style={styles.caption}>Kecocokan {matching.match_rate.toFixed(2)}% · Minimum {matching.minimum_match}%</Text> : null}
          </View>
        </View>

        {status.kind === 'applied' ? <PrimaryButton title="Lihat lamaran saya"
          onPress={() => navigation.navigate('ApplicationDetail', { id: matching.application_id })} disabled={busy} /> : null}

        {gap ? <View style={styles.gap}>
          <Text style={styles.rowTitle}>{gap.nama_skill} · {gap.importance === 'wajib' ? 'Wajib' : 'Nilai tambah'}</Text>
          <Text style={styles.body}>Nilai {gap.current_proficiency}/100 · Minimum {gap.min_proficiency}/100 · Kurang {gap.missing_points} poin</Text>
          <PrimaryButton title="Pelajari keterampilan ini" onPress={() => learn(gap.skill_id)} disabled={disabled} />
        </View> : null}

        {status.kind === 'ready' && !showApplication ? <PrimaryButton title="Lamar lowongan" onPress={() => setShowApplication(true)}
          disabled={disabled} /> : null}
        {status.kind === 'ready' && showApplication ? <View style={styles.gap}>
          <Text accessibilityRole="header" style={styles.rowTitle}>Persetujuan berbagi data</Text>
          <Text style={styles.body}>Industri dapat melihat nama, email, sekolah, jurusan, kelas, biodata dan foto profil (jika ada), nilai saat melamar, dan karya terbaik yang relevan.</Text>
          <Text style={styles.caption}>Akses profil dan bukti dihentikan jika lamaran ditarik atau ditolak. Status, catatan, dan skor tetap tercatat. Salinan yang sudah disimpan penerima berada di luar kendali aplikasi.</Text>
          <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: consent, disabled }}
            disabled={disabled} onPress={() => setConsent(value => !value)} style={styles.consent}>
            <View style={[styles.checkbox, consent && styles.checkboxChecked]}>
              {consent ? <AppIcon name="check" size={16} color={colors.white} /> : null}
            </View>
            <Text style={styles.rowTitle}>Saya setuju berbagi data lamaran</Text>
          </Pressable>
          <PrimaryButton title="Kirim lamaran" onPress={apply} loading={busy} disabled={disabled || !consent} />
          <PrimaryButton title="Batalkan pengisian" variant="outline" disabled={busy}
            onPress={() => { setShowApplication(false); setConsent(false); }} />
        </View> : null}
      </View> : null}

      <View style={styles.section}>
        <Text accessibilityRole="header" style={styles.heading}>Tentang lowongan</Text>
        <Text style={styles.body}>{data.deskripsi || 'Deskripsi belum dicantumkan.'}</Text>
        {data.legacy ? <Text style={styles.caption}>Lengkapi lowongan lama agar bisa tampil di katalog.</Text> : null}
      </View>

      {data.deskripsi_perusahaan ? <View style={styles.section}>
        <Text accessibilityRole="header" style={styles.heading}>Tentang industri</Text>
        <Text style={styles.body}>{data.deskripsi_perusahaan}</Text>
      </View> : null}

      <View style={styles.requirements}>
        <Pressable accessibilityRole="button" accessibilityState={{ expanded: showRequirements }}
          onPress={() => setShowRequirements(value => !value)} style={styles.requirementsToggle}>
          <View style={styles.copy}>
            <Text style={styles.heading}>Persyaratan keterampilan</Text>
            <Text style={styles.caption}>{requirements.length} keterampilan</Text>
          </View>
          <View style={showRequirements ? styles.expandedArrow : undefined}><AppIcon name="next" size={20} /></View>
        </Pressable>
        {showRequirements ? <>
          {matching ? <Text style={styles.caption}>Untuk melamar, target skor dan semua nilai minimum wajib harus terpenuhi. Nilai berasal dari karya yang dinilai guru.</Text> : null}
          {requirements.length === 0 ? <Text style={styles.body}>Persyaratan belum dicantumkan.</Text> : null}
          {requirements.map(item => <View key={item.skill_id} style={styles.requirement}>
            {matching ? <SkillMeter name={item.nama_skill} score={item.current_proficiency} target={item.min_proficiency}
              subtitle={`${item.importance === 'wajib' ? 'Wajib' : 'Nilai tambah'} · Minimum ${item.min_proficiency}/100 · Bobot ${item.weight}`} />
              : <>
                <Text style={styles.rowTitle}>{item.nama_skill}</Text>
                <Text style={styles.body}>{item.importance === 'wajib' ? 'Wajib' : 'Nilai tambah'} · Minimum {item.min_proficiency}/100 · Bobot {item.weight}</Text>
              </>}
            {matching ? <Text style={item.meets_requirement ? styles.met : styles.caption}>
              {item.meets_requirement ? 'Memenuhi syarat minimum' : `Kurang ${item.missing_points} poin dari minimum`}
            </Text> : null}
            {canStudy && item.missing_points > 0 ? <PrimaryButton title="Pelajari keterampilan ini" variant="outline"
              disabled={disabled} onPress={() => learn(item.skill_id)} /> : null}
          </View>)}
        </> : null}
      </View>

      {role === 'industri' ? <View style={styles.section}>
        {data.can_edit ? <PrimaryButton title="Edit lowongan" variant="secondary" disabled={disabled}
          onPress={() => navigation.navigate('VacancyForm', { id })} /> : <Text style={styles.body}>Persyaratan dikunci setelah lamaran masuk. Buat lowongan baru untuk kebutuhan berbeda.</Text>}
        <PrimaryButton title="Lihat pelamar" onPress={() => navigation.navigate('VacancyApplications', { vacancyId: id })} disabled={busy} />
        <PrimaryButton title={data.status_aktif ? 'Tutup lowongan' : 'Buka lowongan'} variant="outline" disabled={disabled} onPress={toggle} />
      </View> : null}
      {!needsRefresh ? <PrimaryButton title="Perbarui informasi" variant="outline" onPress={load} loading={loading} disabled={busy} /> : null}
    </> : null}
  </FormScreen>;
}

const styles = StyleSheet.create({
  section: { gap: spacing.sm },
  facts: { ...surfaces.card, gap: spacing.sm },
  fact: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm },
  allowance: { ...typography.control, color: colors.primaryDark, marginLeft: 25 },
  status: { ...surfaces.tint, gap: spacing.sm },
  matchOverview: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  matchCopy: { flex: 1, gap: spacing.xs },
  statusHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  statusTitle: { ...typography.titleMedium, flex: 1 },
  heading: { ...typography.titleSmall, fontWeight: '700' },
  rowTitle: { ...typography.control, flexShrink: 1 },
  body: { ...typography.bodyMedium, flexShrink: 1 },
  caption: typography.bodySmall,
  met: { ...typography.bodySmall, color: colors.successText },
  gap: { gap: spacing.sm, borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.primaryBorder, paddingTop: spacing.md, marginTop: spacing.xs },
  error: { ...typography.bodyMedium, color: colors.dangerText },
  requirements: { ...surfaces.card, paddingVertical: spacing.xs },
  requirementsToggle: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, minHeight: 60, paddingVertical: 10 },
  copy: { flex: 1, gap: spacing.xs },
  expandedArrow: { transform: [{ rotate: '90deg' }] },
  requirement: { gap: spacing.xs, paddingVertical: spacing.md, borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.border },
  consent: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, minHeight: 48, paddingVertical: spacing.xs },
  checkbox: { width: 23, height: 23, borderWidth: 1, borderColor: colors.primary, borderRadius: 5, alignItems: 'center', justifyContent: 'center' },
  checkboxChecked: { backgroundColor: colors.primary },
});
