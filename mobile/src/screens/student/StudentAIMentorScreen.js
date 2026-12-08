import React, { useCallback, useRef, useState } from 'react';
import { View, Text, FlatList, Pressable, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import api from '../../api/axiosClient';
import ScreenHeader from '../../components/common/ScreenHeader';
import PrimaryButton from '../../components/common/PrimaryButton';
import AppIcon from '../../components/common/AppIcon';
import EmptyState from '../../components/common/EmptyState';
import { SkeletonList } from '../../components/common/Skeleton';
import { learningStatuses } from '../../utils/learning';
import { colors, spacing, surfaces, typography } from '../../utils/theme';

export default function StudentAIMentorScreen({ navigation }) {
  const [data, setData] = useState(null);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState('');
  const [hasMore, setHasMore] = useState(false);
  const generation = useRef(0);
  const load = useCallback(async (offset = 0) => {
    const current = ++generation.current;
    setBusy(true); setError('');
    try {
      const response = await api.get('/ai/modules', { params: { offset } });
      if (generation.current !== current) return;
      setData(previous => ({ ...response.data, items: offset ? [...previous.items, ...response.data.items] : response.data.items }));
      setHasMore(response.data.items.length === 20);
    } catch (failure) { if (generation.current === current) setError(failure.message); }
    finally { if (generation.current === current) setBusy(false); }
  }, []);
  useFocusEffect(useCallback(() => { load(); return () => { generation.current++; }; }, [load]));
  return <SafeAreaView style={styles.safe}>
    <ScreenHeader title="Materi belajar" onBack={() => navigation.goBack()} />
    <FlatList data={data?.items || []} keyExtractor={item => String(item.id)}
      refreshing={busy} onRefresh={() => load()} contentContainerStyle={styles.content}
      ListHeaderComponent={<View style={styles.header}>
        <View style={styles.card}>
          <Text accessibilityRole="header" style={styles.title}>Cari tujuan belajar</Text>
          <Text style={styles.body}>Pilih lowongan, lalu buka keterampilan yang ingin kamu tingkatkan.</Text>
          <PrimaryButton title="Cari lowongan" variant="outline"
            onPress={() => navigation.popTo('StudentRoot', { screen: 'Eksplorasi', params: { view: 'vacancies' } })} />
          {data ? <Text style={styles.caption}>{data.configuration.configured
            ? `Sisa pembuatan materi ${data.remaining_requests} dari ${data.daily_limit} dalam 24 jam.`
            : 'Materi baru sedang tidak tersedia. Kamu bisa membuka materi yang tersimpan.'}</Text> : null}
        </View>
        <Text accessibilityRole="header" style={styles.title}>Riwayat belajar</Text>
        {error ? <><Text accessibilityLiveRegion="polite" style={styles.error}>{error}</Text><PrimaryButton title="Coba lagi" variant="secondary" disabled={busy} onPress={() => load()} /></> : null}
      </View>}
      ListEmptyComponent={error ? null : busy ? <SkeletonList count={3} label="Memuat riwayat belajar" /> : <EmptyState
        kind="learning" title="Belum ada materi belajar"
        description="Buka salah satu lowongan lalu pilih keterampilan yang ingin kamu pelajari dengan Gemini." />}
      renderItem={({ item }) => <Pressable accessibilityRole="button" style={styles.row}
        onPress={() => navigation.navigate('LearningModule', { id: item.id })}>
        <AppIcon name="book" size={20} />
        <View style={styles.copy}>
          <Text style={styles.status}>{learningStatuses[item.generation_status]}</Text>
          <Text style={styles.itemTitle}>{item.title}</Text>
          <Text style={styles.body}>{item.nama_skill}</Text>
          {item.progress.attempt_count > 0 ? <Text style={styles.caption}>Nilai latihan terbaik {item.progress.best_score}/100</Text> : null}
        </View>
        <AppIcon name="next" size={17} color={colors.textMuted} />
      </Pressable>}
      ListFooterComponent={hasMore ? <PrimaryButton title="Muat berikutnya" onPress={() => load(data.items.length)} loading={busy} /> : null} />
  </SafeAreaView>;
}
const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, paddingTop: spacing.sm, gap: spacing.sm },
  header: { gap: spacing.md },
  card: { ...surfaces.tint, gap: spacing.sm },
  row: { ...surfaces.card, flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginTop: spacing.sm },
  copy: { flex: 1, gap: 4 },
  itemTitle: { ...typography.titleSmall, fontWeight: '700' },
  title: typography.titleMedium,
  body: typography.bodyMedium,
  status: { ...typography.control, color: colors.primary },
  caption: typography.bodySmall,
  error: { ...typography.bodyMedium, color: colors.dangerText },
});
