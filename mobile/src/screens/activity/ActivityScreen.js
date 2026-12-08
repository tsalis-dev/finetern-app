import React, { useCallback, useRef, useState } from 'react';
import { AppState, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import api from '../../api/axiosClient';
import AppIcon from '../../components/common/AppIcon';
import PrimaryButton from '../../components/common/PrimaryButton';
import ScreenHeader from '../../components/common/ScreenHeader';
import EmptyState from '../../components/common/EmptyState';
import { SkeletonList } from '../../components/common/Skeleton';
import { showToast } from '../../store/useToastStore';
import { colors, spacing, surfaces, typography } from '../../utils/theme';

const categories = {
  portfolio: {
    route: 'PortfolioDetail', icon: 'folder',
    labels: {
      submitted: 'Karya baru untuk diperiksa', resubmitted: 'Perbaikan karya masuk',
      approved: 'Karyamu disetujui', revision: 'Karyamu perlu diperbaiki', rejected: 'Karyamu ditolak',
    },
  },
  application: {
    route: 'ApplicationDetail', icon: 'briefcase',
    labels: {
      submitted: 'Lamaran masuk', reviewed: 'Lamaran sedang diproses',
      accepted: 'Lamaran diterima', rejected: 'Lamaran ditolak', withdrawn: 'Lamaran ditarik',
    },
  },
  verification: {
    route: 'VerificationDetail', icon: 'check',
    labels: {
      submitted: 'Pengajuan verifikasi baru', resubmitted: 'Perbaikan verifikasi masuk',
      approved: 'Verifikasi disetujui', needs_revision: 'Verifikasi perlu perbaikan', rejected: 'Verifikasi ditolak',
      suspended: 'Akses institusi ditangguhkan', reactivated: 'Akses institusi diaktifkan',
    },
  },
};
const dateFormat = new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short' });

export default function ActivityScreen({ navigation }) {
  const [page, setPage] = useState({ items: [], nextCursor: null });
  const [loading, setLoading] = useState('latest');
  const [error, setError] = useState('');
  const [opening, setOpening] = useState(false);
  const [markingAll, setMarkingAll] = useState(false);
  const requestRef = useRef(null);
  const openingRef = useRef(null);
  const browsingOlder = useRef(false);

  const load = useCallback(async (cursor = null, silent = false) => {
    if ((cursor || silent) && requestRef.current) return;
    requestRef.current?.abort();
    const request = new AbortController();
    requestRef.current = request;
    if (!silent) {
      browsingOlder.current = Boolean(cursor);
      setLoading(cursor ? 'older' : 'latest');
      setError('');
    }
    try {
      const { data } = await api.get('/activity', { params: { cursor: cursor ?? undefined }, signal: request.signal });
      if (!request.signal.aborted) setPage(previous => ({
        items: cursor ? [...previous.items, ...data.items] : data.items,
        nextCursor: data.nextCursor,
      }));
    } catch (failure) {
      if (!silent && !request.signal.aborted) setError(failure.message);
    } finally {
      if (requestRef.current === request) {
        requestRef.current = null;
        if (!request.signal.aborted && !silent) setLoading(null);
      }
    }
  }, []);

  useFocusEffect(useCallback(() => {
    load();
    const refresh = () => {
      if (!browsingOlder.current && AppState.currentState === 'active') load(null, true);
    };
    const timer = setInterval(refresh, 20000);
    const subscription = AppState.addEventListener('change', refresh);
    return () => {
      requestRef.current?.abort();
      openingRef.current?.abort();
      clearInterval(timer);
      subscription.remove();
    };
  }, [load]));

  const open = async item => {
    if (openingRef.current) return;
    const destination = categories[item.source].route;
    if (item.read_at) {
      navigation.navigate(destination, { id: item.target_id });
      return;
    }
    const request = new AbortController();
    openingRef.current = request;
    setOpening(true);
    setError('');
    try {
      await api.patch(`/activity/${item.source}/${item.event_id}/read`, undefined, { signal: request.signal });
      if (!request.signal.aborted) navigation.navigate(destination, { id: item.target_id });
    } catch (failure) {
      if (!request.signal.aborted) setError(failure.message);
    } finally {
      openingRef.current = null;
      setOpening(false);
    }
  };

  const hasUnread = page.items.some(item => !item.read_at);
  const markAllRead = async () => {
    if (markingAll || opening || !hasUnread) return;
    setMarkingAll(true);
    setError('');
    try {
      await api.post('/activity/read-all');
      const now = new Date().toISOString();
      setPage(previous => ({ ...previous, items: previous.items.map(item => item.read_at ? item : { ...item, read_at: now }) }));
      showToast('Semua aktivitas ditandai dibaca.', { tone: 'success' });
    } catch (failure) {
      setError(failure.message);
    } finally {
      setMarkingAll(false);
    }
  };

  return <SafeAreaView style={styles.safe}>
    <ScreenHeader title="Aktivitas" onBack={() => navigation.goBack()} />
    <FlatList data={page.items} keyExtractor={item => `${item.source}:${item.event_id}`}
      contentContainerStyle={styles.content} refreshing={loading === 'latest'} onRefresh={() => load()}
      ListHeaderComponent={error || hasUnread ? <View style={styles.feedback}>
        {hasUnread ? <PrimaryButton title="Tandai semua dibaca" variant="secondary" loading={markingAll}
          disabled={Boolean(loading) || opening} onPress={markAllRead} /> : null}
        {error ? <>
          <Text accessibilityLiveRegion="polite" style={styles.error}>{error}</Text>
          <PrimaryButton title="Muat ulang" variant="secondary" onPress={() => load()} disabled={Boolean(loading)} />
        </> : null}
      </View> : null}
      ListEmptyComponent={error ? null : loading ? <SkeletonList count={4} lines={2} label="Memuat aktivitas" /> : <EmptyState
        kind="activity" title="Belum ada aktivitas"
        description="Pembaruan penilaian karya, verifikasi akun, dan seleksi lamaran akan muncul di sini." />}
      renderItem={({ item }) => {
        const category = categories[item.source];
        const label = category.labels[item.action] || 'Pembaruan aktivitas';
        return <Pressable accessibilityRole="button" disabled={opening}
          accessibilityLabel={`${item.read_at ? '' : 'Belum dibaca. '}${label}. ${item.title}`}
          onPress={() => open(item)} style={({ pressed }) => [styles.card, !item.read_at && styles.unread, pressed && styles.pressed]}>
          <View style={styles.icon}><AppIcon name={category.icon} size={20} /></View>
          <View style={styles.copy}>
            <Text style={styles.label}>{label}</Text>
            <Text style={typography.bodyMedium}>{item.title}</Text>
            <Text style={typography.bodySmall}>{dateFormat.format(new Date(item.occurred_at))}</Text>
          </View>
          {item.read_at ? <AppIcon name="next" size={18} /> : <Text style={styles.newLabel}>Baru</Text>}
        </Pressable>;
      }}
      ListFooterComponent={page.nextCursor ? <PrimaryButton title="Muat berikutnya" variant="secondary"
        loading={loading === 'older'} disabled={loading === 'latest'} onPress={() => load(page.nextCursor)} /> : null}
    />
  </SafeAreaView>;
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  content: { paddingHorizontal: spacing.lg, paddingTop: spacing.sm, paddingBottom: spacing.xl },
  card: { ...surfaces.card, flexDirection: 'row', gap: spacing.sm, alignItems: 'flex-start', marginBottom: spacing.sm },
  unread: { backgroundColor: colors.primaryLight, borderColor: colors.primaryBorder },
  pressed: { opacity: 0.7 },
  icon: { ...surfaces.icon, backgroundColor: colors.surfaceElevated, width: 36, height: 36 },
  copy: { flex: 1, gap: spacing.xs },
  label: { ...typography.titleSmall, fontWeight: '700' },
  newLabel: { ...typography.bodySmall, fontWeight: '700', color: colors.primary },
  feedback: { gap: spacing.sm, paddingBottom: spacing.md },
  error: { ...typography.bodyMedium, color: colors.dangerText },
  empty: surfaces.card,
});
