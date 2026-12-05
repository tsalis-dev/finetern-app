import React, { useCallback, useRef, useState } from 'react';
import { FlatList, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import api from '../../api/axiosClient';
import ScreenHeader from './ScreenHeader';
import SectionTabs from './SectionTabs';
import PrimaryButton from './PrimaryButton';
import AppIcon from './AppIcon';
import { portfolioStatuses } from '../../utils/portfolio';
import { colors, spacing } from '../../utils/theme';

const views = [['projects', 'Karya saya'], ['skills', 'Keterampilan']];
const workFilters = [
  ['', 'Semua'], ['revision', 'Perlu perbaikan'], ['pending', 'Menunggu'], ['approved', 'Disetujui'], ['rejected', 'Ditolak'],
];
const reviewFilters = [
  ['pending', 'Menunggu'], ['revision', 'Perlu revisi'], ['approved', 'Disetujui'], ['rejected', 'Ditolak'],
];
const pageSize = 30;

export default function PortfolioListScreen({ navigation, route, review = false }) {
  const view = route?.params?.view || 'projects';
  const status = review ? route?.params?.reviewStatus || 'pending' : route?.params?.workStatus || '';
  const showSkills = !review && view === 'skills';
  const [data, setData] = useState(null);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState('');
  const generation = useRef(0);

  const load = useCallback(async (offset = 0) => {
    const current = ++generation.current;
    setBusy(true);
    setError('');
    try {
      const response = await api.get(review ? '/portfolios/queue' : '/portfolios/mine', {
        params: review ? { status, offset } : { workStatus: status || undefined, offset },
      });
      if (generation.current !== current) return;
      const next = review ? { items: response.data } : response.data;
      setData(previous => ({
        ...next, status, items: offset ? [...previous.items, ...next.items] : next.items,
        hasMore: next.items.length === pageSize,
      }));
    } catch (failure) {
      if (generation.current === current) setError(failure.message);
    } finally {
      if (generation.current === current) setBusy(false);
    }
  }, [review, status]);
  useFocusEffect(useCallback(() => { load(); return () => { generation.current++; }; }, [load]));

  const current = data?.status === status ? data : null;
  const summary = data?.summary;
  const items = (showSkills ? data?.skills : current?.items) || [];
  const filters = review ? reviewFilters : workFilters;
  const selectStatus = key => {
    if (key === status) return;
    generation.current++;
    setError('');
    setBusy(true);
    navigation.setParams(review ? { reviewStatus: key } : { workStatus: key });
  };
  const emptyMessage = showSkills ? 'Belum ada keterampilan yang dinilai guru dari karya.'
    : review && status === 'pending' ? 'Semua pengajuan sudah ditangani. Karya baru dan pengajuan ulang akan muncul di sini.'
      : status ? 'Belum ada karya dengan status ini.' : 'Ajukan proyek yang pernah kamu kerjakan untuk mendapat penilaian guru.';

  return <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
    <ScreenHeader title={review ? 'Bukti karya siswa' : 'Karya'} />
    {!review ? <SectionTabs choices={views} value={view} onChange={next => navigation.setParams({ view: next })} /> : null}
    <FlatList data={items} keyExtractor={item => String(item.id)}
      refreshing={busy && data !== null} onRefresh={() => load()} contentContainerStyle={styles.content}
      ListHeaderComponent={<View style={styles.header}>
        {showSkills ? <Text style={styles.body}>Nilai dari karya yang sudah disetujui guru. Latihan dan kuis tercatat di Materi belajar.</Text> : <>
          {!review ? <PrimaryButton title="Ajukan karya" onPress={() => navigation.navigate('PortfolioForm')} /> : null}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filters}>
            {filters.map(([key, label]) => <Pressable key={key} accessibilityRole="button" accessibilityState={{ selected: status === key }}
              onPress={() => selectStatus(key)} style={[styles.filter, status === key && styles.selected]}>
              <Text style={[styles.filterLabel, status === key && styles.activeLabel]}>
                {label}{summary && key && summary[key] > 0 ? ' (' + summary[key] + ')' : ''}
              </Text>
            </Pressable>)}
          </ScrollView>
          {review && status === 'pending' && items.length > 0 ? <Text style={styles.caption}>Pengajuan paling lama tampil lebih dulu.</Text> : null}
        </>}
        {error ? <>
          <Text accessibilityLiveRegion="polite" style={styles.error}>{error}</Text>
          <PrimaryButton title="Coba lagi" variant="secondary" onPress={() => load()} disabled={busy} />
        </> : null}
      </View>}
      ListEmptyComponent={error ? null : <Text accessibilityLiveRegion="polite" style={styles.empty}>
        {busy ? 'Memuat karya…' : emptyMessage}
      </Text>}
      renderItem={({ item }) => showSkills ? <View style={styles.row}>
        <AppIcon name="code" size={22} />
        <View style={styles.copy}>
          <Text style={styles.title}>{item.nama_skill}</Text><Text style={styles.caption}>{item.evidence_count} karya disetujui</Text>
        </View>
        <Text style={styles.grade}>{item.proficiency}<Text style={styles.caption}>/100</Text></Text>
      </View> : <Pressable accessibilityRole="button" style={({ pressed }) => [styles.row, pressed && styles.pressed]}
        onPress={() => navigation.navigate('PortfolioDetail', { id: item.id })}>
        <View style={styles.mark}><AppIcon name="folder" size={20} /></View>
        <View style={styles.copy}>
          <Text numberOfLines={2} style={styles.title}>{item.title}</Text>
          {review ? <Text style={styles.body}>{[item.nama_lengkap, item.kelas].filter(Boolean).join(' · ')}</Text> : null}
          <Text style={review ? styles.caption : styles.body}>{item.nama_skill}</Text>
          <View style={styles.meta}>
            {!review || item.revision_number > 1 ? <Text style={[styles.status, item.status_verifikasi === 'approved' && !item.legacy && styles.approved]}>
              {review ? `Versi ${item.revision_number}` : item.legacy ? 'Data lama · perlu diajukan ulang' : portfolioStatuses[item.status_verifikasi]}
            </Text> : null}
            {item.assessed_proficiency != null ? <Text style={styles.caption}>Nilai {item.assessed_proficiency}/100</Text> : null}
          </View>
          {!review && item.status_verifikasi === 'revision' && !item.legacy ? <Text style={styles.link}>Lihat catatan dan perbaiki</Text>
            : !review && item.catatan_guru ? <Text style={styles.caption}>Catatan guru tersedia</Text> : null}
        </View>
        <AppIcon name="next" size={18} color={colors.textMuted} />
      </Pressable>}
      ListFooterComponent={!showSkills && current?.hasMore
        ? <PrimaryButton title="Muat berikutnya" variant="secondary" onPress={() => load(items.length)} loading={busy} />
        : null} />
  </SafeAreaView>;
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  content: { paddingHorizontal: spacing.lg, paddingTop: spacing.sm, paddingBottom: spacing.xl },
  header: { gap: spacing.sm, paddingBottom: spacing.sm },
  filters: { flexDirection: 'row', gap: spacing.md, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.border },
  filter: { minHeight: 46, paddingVertical: 10, justifyContent: 'center', borderBottomWidth: 2, borderColor: 'transparent' },
  selected: { borderColor: colors.primary },
  filterLabel: { fontSize: 13, lineHeight: 20, color: colors.textSecondary },
  activeLabel: { color: colors.primary, fontWeight: '700' },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, paddingVertical: 15, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.border },
  mark: { width: 36, height: 36, borderRadius: 10, backgroundColor: colors.primaryLight, alignItems: 'center', justifyContent: 'center' },
  copy: { flex: 1, gap: spacing.xs },
  meta: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 12, rowGap: 4 },
  title: { fontSize: 16, lineHeight: 23, fontWeight: '700', color: colors.textPrimary },
  body: { fontSize: 14, color: colors.textSecondary, lineHeight: 21 },
  caption: { fontSize: 12, color: colors.textMuted, lineHeight: 19 },
  grade: { fontSize: 20, fontWeight: '700', color: colors.primary },
  status: { color: colors.primaryDark, fontSize: 13, lineHeight: 20, fontWeight: '600' },
  approved: { color: colors.successText },
  link: { color: colors.primary, fontSize: 13, lineHeight: 21, fontWeight: '600' },
  empty: { color: colors.textSecondary, lineHeight: 22, paddingVertical: spacing.md },
  error: { color: colors.primaryDark, lineHeight: 22 },
  pressed: { opacity: 0.65 },
});
