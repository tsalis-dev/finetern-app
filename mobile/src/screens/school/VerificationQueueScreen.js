import React, { useState, useCallback, useRef } from 'react';
import { View, Text, FlatList, Pressable, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import api from '../../api/axiosClient';
import ScreenHeader from '../../components/common/ScreenHeader';
import SectionTabs from '../../components/common/SectionTabs';
import PrimaryButton from '../../components/common/PrimaryButton';
import AppIcon from '../../components/common/AppIcon';
import EmptyState from '../../components/common/EmptyState';
import { SkeletonList } from '../../components/common/Skeleton';
import { useAuthStore } from '../../store/useAuthStore';
import { colors, spacing, surfaces, typography } from '../../utils/theme';

const statuses = [['pending', 'Menunggu'], ['needs_revision', 'Perlu revisi'], ['approved', 'Disetujui'], ['rejected', 'Ditolak']];
const kinds = [['', 'Semua'], ['student', 'Siswa'], ['teacher', 'Guru']];
const pageSize = 30;

export default function VerificationQueueScreen({ navigation, route }) {
  const coordinator = useAuthStore(state => state.user?.posisi === 'koordinator');
  const status = route.params?.reviewStatus || 'pending';
  const kind = coordinator ? route.params?.kind || '' : '';
  const filterKey = `${status}:${kind}`;
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState('');
  const generation = useRef(0);

  const load = useCallback(async (offset = 0) => {
    const current = ++generation.current;
    setBusy(true);
    setError('');
    try {
      const { data } = await api.get('/verification/queue', { params: { status, offset, kind: kind || undefined } });
      if (current !== generation.current) return;
      setResult(previous => ({ filterKey, rows: offset ? [...previous.rows, ...data] : data, hasMore: data.length === pageSize }));
    } catch (failure) {
      if (current === generation.current) setError(failure.message);
    } finally {
      if (current === generation.current) setBusy(false);
    }
  }, [status, kind, filterKey]);

  useFocusEffect(useCallback(() => { load(); return () => { generation.current++; }; }, [load]));

  const changeFilter = params => {
    generation.current++;
    setBusy(true);
    setError('');
    navigation.setParams(params);
  };
  const current = result?.filterKey === filterKey ? result : null;
  const empty = status === 'pending' ? 'Tidak ada pengajuan yang menunggu pemeriksaan.' : 'Tidak ada pengajuan dengan status ini.';

  return <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
    <ScreenHeader title="Verifikasi akun" subtitle={coordinator ? 'Pengajuan siswa dan guru di sekolahmu.' : 'Pengajuan siswa di sekolahmu.'} />
    <View style={styles.filters}>
      {statuses.map(([key, label]) => <Pressable key={key} accessibilityRole="tab" accessibilityState={{ selected: status === key }}
        onPress={() => { if (key !== status) changeFilter({ reviewStatus: key }); }} style={[styles.filter, status === key && styles.active]}>
        <Text style={[styles.body, status === key && styles.selectedLabel]}>{label}</Text>
      </Pressable>)}
    </View>
    {coordinator ? <SectionTabs choices={kinds} value={kind} onChange={value => { if (value !== kind) changeFilter({ kind: value }); }} /> : null}
    <FlatList data={current?.rows || []} keyExtractor={item => String(item.id)} contentContainerStyle={styles.content}
      refreshing={busy && current !== null} onRefresh={() => load()}
      ListHeaderComponent={error ? <View style={styles.feedback}>
        <Text accessibilityLiveRegion="polite" style={styles.error}>{error}</Text>
        <PrimaryButton title="Coba lagi" variant="secondary" onPress={() => load()} disabled={busy} />
      </View> : null}
      ListEmptyComponent={error ? null : busy ? <SkeletonList count={3} label="Memuat pengajuan" /> : <EmptyState
        kind="verification" title={status === 'pending' ? 'Semua pengajuan selesai' : 'Belum ada pengajuan'} description={empty} />}
      renderItem={({ item }) => <Pressable accessibilityRole="button" onPress={() => navigation.navigate('VerificationDetail', { id: item.id })}
        style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
        <View style={styles.mark}><AppIcon name={item.kind === 'teacher' ? 'book' : 'user'} size={20} /></View>
        <View style={styles.copy}>
          <Text style={styles.title}>{item.title}</Text>
          <Text style={styles.body}>{item.kind === 'teacher' ? 'Guru' : ['Siswa', item.student_class].filter(Boolean).join(' · ')}</Text>
          <Text style={styles.caption} numberOfLines={1}>{item.applicant_email}</Text>
        </View>
        <AppIcon name="next" size={18} color={colors.textMuted} />
      </Pressable>}
      ListFooterComponent={current?.hasMore ? <PrimaryButton title="Muat berikutnya" variant="secondary" onPress={() => load(current.rows.length)} loading={busy} /> : null} />
  </SafeAreaView>;
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  filters: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginHorizontal: spacing.lg, marginBottom: spacing.sm },
  filter: surfaces.pill,
  active: surfaces.selectedPill,
  selectedLabel: { color: colors.primary, fontWeight: '700' },
  content: { paddingHorizontal: spacing.lg, paddingTop: spacing.sm, paddingBottom: spacing.xl },
  row: { ...surfaces.card, flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.sm },
  mark: { ...surfaces.icon, width: 38, height: 38 },
  copy: { flex: 1, gap: spacing.xs },
  title: { ...typography.titleSmall, fontWeight: '700' },
  body: typography.bodyMedium,
  caption: typography.bodySmall,
  empty: { ...typography.bodyMedium, paddingVertical: spacing.md },
  feedback: { gap: spacing.sm, paddingVertical: spacing.md },
  error: { ...typography.bodyMedium, color: colors.dangerText },
  pressed: { opacity: 0.65 },
});
