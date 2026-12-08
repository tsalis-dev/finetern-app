import React, { useCallback, useRef, useState } from 'react';
import { RefreshControl, Text, View, StyleSheet } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import api from '../../api/axiosClient';
import FormScreen from '../../components/common/FormScreen';
import FadeInView from '../../components/common/FadeInView';
import BrandLogo from '../../components/common/BrandLogo';
import ActivityButton from '../../components/common/ActivityButton';
import PrimaryButton from '../../components/common/PrimaryButton';
import { useAuthStore } from '../../store/useAuthStore';
import { getTimeGreeting } from '../../utils/greeting';
import { colors, spacing, surfaces, typography } from '../../utils/theme';

export default function IndustryDashboardScreen({ navigation }) {
  const user = useAuthStore(state => state.user);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const requestRef = useRef(null);

  const load = useCallback(async () => {
    requestRef.current?.abort();
    const controller = new AbortController();
    requestRef.current = controller;
    setLoading(true);
    setError('');
    try {
      const options = { signal: controller.signal };
      const [vacancies, applications] = await Promise.all([
        api.get('/vacancies/mine', options),
        api.get('/applications/industry', options),
      ]);
      if (!controller.signal.aborted) {
        setData({ vacancies: vacancies.data.summary, applications: applications.data.summary });
      }
    } catch (failure) {
      if (!controller.signal.aborted) setError(failure.message);
    } finally {
      if (!controller.signal.aborted) setLoading(false);
    }
  }, []);

  useFocusEffect(useCallback(() => {
    load();
    return () => requestRef.current?.abort();
  }, [load]));

  return <FormScreen title={user?.nama || 'Dashboard industri'} subtitle={`${getTimeGreeting()} · Buka kesempatan magang dan kelola proses seleksi siswa berdasarkan bukti keterampilan.`} ambientTop
    headerAction={<ActivityButton navigation={navigation} />}
    refreshControl={<RefreshControl refreshing={loading && data !== null} onRefresh={load} colors={[colors.primary]} tintColor={colors.primary} />}>
    {error ? <Text accessibilityLiveRegion="polite" style={styles.error}>{error}</Text> : null}
    <FadeInView style={styles.metrics}>
      <View pointerEvents="none" accessible={false} style={styles.watermark}>
        <BrandLogo size={126} color={colors.white} markOnly />
      </View>
      {[
      ['Lowongan aktif', data?.vacancies.active],
      ['Lamaran masuk', data?.applications.total],
      ['Menunggu seleksi', data?.applications.pending],
      ['Diterima', data?.applications.accepted],
    ].map(([label, value]) => <View key={label} style={styles.metric}><Text style={styles.value}>{value ?? '…'}</Text><Text style={styles.metricLabel}>{label}</Text></View>)}</FadeInView>
    <View style={styles.card}><Text style={styles.heading}>Temukan calon peserta magang</Text><Text style={styles.body}>Tetapkan keterampilan wajib, nilai minimum, dan bobot yang sesuai pekerjaan. Siswa melamar setelah memenuhi syarat.</Text><PrimaryButton title="+ Terbitkan lowongan" onPress={() => navigation.navigate('VacancyForm')} /><PrimaryButton title="Kelola lowongan" variant="secondary" onPress={() => navigation.navigate('Lowongan')} /></View>
    <View style={styles.card}><Text style={styles.heading}>Periksa lamaran dan karya</Text><Text style={styles.body}>Profil dan bukti relevan tersedia setelah siswa menyetujui berbagi data saat melamar. Catat hasil seleksi agar siswa dan sekolah dapat memantaunya.</Text><PrimaryButton title="Lihat pelamar" variant="secondary" onPress={() => navigation.navigate('Pelamar')} /></View>
  </FormScreen>;
}

const styles = StyleSheet.create({
  metrics: { ...surfaces.feature, flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md, overflow: 'hidden' },
  watermark: { position: 'absolute', right: -16, top: -12, opacity: 0.08 },
  metric: { flexGrow: 1, flexBasis: '44%', paddingVertical: spacing.xs, gap: spacing.xs },
  value: { ...typography.titleLarge, color: colors.white, fontVariant: ['tabular-nums'] },
  metricLabel: { ...typography.bodyMedium, color: colors.onPrimaryMuted },
  card: { ...surfaces.card, gap: spacing.sm },
  heading: { ...typography.titleSmall, fontWeight: '700' },
  body: typography.bodyMedium,
  error: { ...typography.bodyMedium, color: colors.dangerText },
});
