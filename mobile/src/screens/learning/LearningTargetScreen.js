import React, { useCallback, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import api from '../../api/axiosClient';
import FormScreen from '../../components/common/FormScreen';
import PrimaryButton from '../../components/common/PrimaryButton';
import { learningRequest } from '../../utils/learning';
import { colors, spacing, borderRadius } from '../../utils/theme';

export default function LearningTargetScreen({ route, navigation }) {
  const { vacancyId, skillId } = route.params;
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const generation = useRef(0);
  const locked = useRef(false);

  const load = useCallback(async () => {
    const current = ++generation.current;
    setLoading(true);
    setError('');
    try {
      const result = await api.get('/ai/gaps/' + vacancyId);
      if (current === generation.current) setData(result.data);
    } catch (failure) {
      if (current === generation.current) {
        setData(null);
        setError(failure.message);
      }
    } finally {
      if (current === generation.current) setLoading(false);
    }
  }, [vacancyId]);
  useFocusEffect(useCallback(() => {
    load();
    return () => { generation.current++; };
  }, [load]));

  const gap = data?.gaps.find(item => item.id === skillId);
  const canGenerate = Boolean(data?.configuration.configured && data.remaining_requests > 0);
  const start = async () => {
    if (!gap || loading || locked.current) return;
    if (gap.module_id) {
      navigation.navigate('LearningModule', { id: gap.module_id });
      return;
    }
    if (!canGenerate) return;
    locked.current = true;
    setBusy(true);
    setError('');
    try {
      const body = learningRequest(vacancyId, skillId, data.vacancy.revision_number);
      const result = await api.post('/ai/generate-sprint', body, { timeout: 65000 });
      if (navigation.isFocused()) navigation.replace('LearningModule', { id: result.data.id });
    } catch (failure) {
      setError(failure.message);
    } finally {
      locked.current = false;
      setBusy(false);
    }
  };

  return <FormScreen onBack={() => navigation.goBack()} backDisabled={busy}
    title={gap?.nama_skill || 'Tujuan belajar'} subtitle={data?.vacancy.title}>
    {loading && !data ? <ActivityIndicator color={colors.primary} accessibilityLabel="Memuat tujuan belajar" /> : null}
    {gap ? <>
      <View style={styles.target}>
        <Text accessibilityRole="header" style={styles.heading}>Target lowongan</Text>
        <Text style={styles.body}>Nilai dari guru {gap.current_proficiency}/100 · Target {gap.target_proficiency}/100</Text>
        <Text style={styles.gap}>Kurang {gap.missing_points} poin · {gap.importance === 'wajib' ? 'Wajib' : 'Nilai tambah'}</Text>
      </View>
      <View style={styles.section}>
        <Text accessibilityRole="header" style={styles.heading}>Materi, latihan, dan mini proyek</Text>
        <Text style={styles.body}>Belajar dari contoh, jawab tiga soal latihan, lalu ajukan hasil mini proyek untuk dinilai guru.</Text>
        {gap.module_id
          ? <Text style={styles.caption}>{gap.module_status === 'generating' ? 'Materi untuk target ini sedang disiapkan.' : 'Materi untuk target ini sudah tersimpan.'}</Text>
          : <Text style={styles.caption}>{data.configuration.configured
            ? `Sisa pembuatan materi ${data.remaining_requests} dari ${data.daily_limit} dalam 24 jam.`
            : 'Pembuatan materi baru belum tersedia.'}</Text>}
        {!gap.module_id ? <Text style={styles.caption}>Gemini menerima topik dan target keterampilan. Nama, email, berkas, serta jawaban latihan tetap di Finetern.</Text> : null}
        {error ? <Text accessibilityLiveRegion="polite" style={styles.error}>{error}</Text> : null}
        <PrimaryButton title={gap.module_id
          ? gap.module_status === 'generating' ? 'Lihat status materi' : 'Buka materi tersimpan'
          : 'Buat materi dengan Gemini'} onPress={start} loading={busy} disabled={loading || (!gap.module_id && !canGenerate)} />
        {busy ? <Text accessibilityLiveRegion="polite" style={styles.caption}>Sedang menyiapkan materi…</Text> : null}
      </View>
    </> : data ? <Text style={styles.body}>Keterampilan ini sudah memenuhi target atau sudah dikeluarkan dari persyaratan lowongan.</Text>
      : error ? <Text accessibilityLiveRegion="polite" style={styles.error}>{error}</Text> : null}
    {data || error ? <PrimaryButton title="Periksa kebutuhan terbaru" variant="secondary" onPress={load}
      disabled={busy || loading} /> : null}
  </FormScreen>;
}

const styles = StyleSheet.create({
  target: { padding: spacing.md, gap: spacing.sm, backgroundColor: colors.primaryLight, borderRadius: borderRadius.lg },
  section: { gap: spacing.sm },
  heading: { fontSize: 18, lineHeight: 25, fontWeight: '700', color: colors.textPrimary },
  gap: { color: colors.primaryDark, fontWeight: '700', lineHeight: 22 },
  body: { color: colors.textSecondary, fontSize: 15, lineHeight: 23 },
  caption: { color: colors.textMuted, fontSize: 13, lineHeight: 21 },
  error: { color: colors.primaryDark, lineHeight: 22 },
});
