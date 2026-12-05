import React, { useCallback, useRef, useState } from 'react';
import { Alert, Text, View, FlatList, Pressable, TextInput, Keyboard, ActivityIndicator, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import api from '../../api/axiosClient';
import { settleVacancyBookmarks, writeVacancyBookmark } from '../../api/vacancyBookmarks';
import ScreenHeader from './ScreenHeader';
import AppIcon from './AppIcon';
import PrimaryButton from './PrimaryButton';
import VacancyBookmarkButton from './VacancyBookmarkButton';
import { formatAllowance, formatDeadline, workModes, vacancyStatus } from '../../utils/recruitment';
import { borderRadius, colors, spacing, surfaces, typography } from '../../utils/theme';

export default function VacancyListScreen({ navigation, own = false, embedded = false, savedOnly = false, onBrowse }) {
  const [input, setInput] = useState(''), [query, setQuery] = useState('');
  const [items, setItems] = useState([]), [busy, setBusy] = useState(true), [error, setError] = useState(''), [hasMore, setHasMore] = useState(false);
  const [savingId, setSavingId] = useState(null);
  const generation = useRef(0);
  const saving = useRef(false);
  const load = useCallback(async (offset = 0) => {
    const current = ++generation.current;
    setBusy(true); setError('');
    try {
      if (!own) await settleVacancyBookmarks();
      if (current !== generation.current) return;
      const endpoint = own ? '/vacancies/mine' : savedOnly ? '/vacancies/saved' : '/vacancies';
      const response = await api.get(endpoint, { params: { offset, q: query } });
      if (current !== generation.current) return;
      setItems(previous => offset ? [...previous, ...response.data.items] : response.data.items); setHasMore(response.data.items.length === 20);
    } catch (failure) { if (current === generation.current) setError(failure.message); }
    finally { if (current === generation.current) setBusy(false); }
  }, [own, query, savedOnly]);
  useFocusEffect(useCallback(() => { load(); return () => { generation.current++; }; }, [load]));
  const toggleBookmark = async item => {
    if (busy || saving.current) return;
    saving.current = true;
    setSavingId(item.id);
    try {
      const bookmarked = await writeVacancyBookmark(item.id, !item.bookmarked);
      setItems(previous => previous.flatMap(row => {
        if (row.id !== item.id) return [row];
        return savedOnly && !bookmarked ? [] : [{ ...row, bookmarked }];
      }));
    } catch (failure) {
      if (navigation.isFocused()) Alert.alert('Simpanan belum bisa diperbarui', failure.message);
    } finally {
      saving.current = false;
      setSavingId(null);
    }
  };
  const search = (nextQuery = input.trim()) => {
    Keyboard.dismiss();
    if (query === nextQuery) {
      load();
      return;
    }
    generation.current++;
    setItems([]); setHasMore(false); setBusy(true); setError('');
    setQuery(nextQuery);
  };
  const clearSearch = () => {
    setInput('');
    if (query) search('');
    else Keyboard.dismiss();
  };
  return <SafeAreaView style={styles.safe} edges={embedded ? [] : ['top', 'left', 'right']}>
    {!embedded ? <ScreenHeader title={own ? 'Lowongan' : 'Temukan tempat bertumbuh'} subtitle={own ? 'Kelola kesempatan magang di industrimu.' : 'Temukan posisi yang sesuai dengan keterampilanmu.'} /> : null}
    <FlatList data={items} keyExtractor={item => String(item.id)} refreshing={busy} onRefresh={() => load()} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}
      ListHeaderComponent={<View style={styles.header}>
        {own ? <PrimaryButton title="+ Terbitkan lowongan" onPress={() => navigation.navigate('VacancyForm')} /> : savedOnly ? null : <>
          <View style={styles.searchBar}><AppIcon name="search" size={20} color={colors.textMuted} />
            <TextInput accessibilityLabel="Cari posisi, industri, atau lokasi" placeholder="Posisi, industri, atau lokasi" placeholderTextColor={colors.textMuted} value={input} onChangeText={setInput} maxLength={100} autoCapitalize="none" autoCorrect={false} returnKeyType="search" onSubmitEditing={() => search()} style={styles.searchInput} />
            {input || query ? <Pressable accessibilityRole="button" accessibilityLabel="Hapus pencarian"
              onPress={clearSearch} style={styles.clearButton}><AppIcon name="close" size={20} color={colors.textSecondary} /></Pressable> : null}
            <Pressable accessibilityRole="button" accessibilityLabel="Jalankan pencarian lowongan" onPress={() => search()}
              style={styles.searchButton}>{busy ? <ActivityIndicator color={colors.white} size="small" /> : <AppIcon name="arrow" size={20} color={colors.white} />}</Pressable>
          </View>
          <Text accessibilityRole="header" accessibilityLiveRegion="polite" style={styles.listTitle}>
            {query ? `Hasil untuk “${query}”` : 'Lowongan aktif'}
          </Text>
        </>}
        {error ? <><Text accessibilityLiveRegion="polite" style={styles.error}>{error}</Text><PrimaryButton title="Coba lagi" variant="secondary" onPress={() => load()} disabled={busy} /></> : null}
      </View>}
      ListEmptyComponent={error ? null : <View style={styles.empty}>
        <Text accessibilityLiveRegion="polite" style={styles.body}>
          {busy ? 'Memuat lowongan…' : own ? 'Belum ada lowongan. Terbitkan posisi magang pertamamu.'
            : savedOnly ? 'Belum ada lowongan disimpan. Ketuk ikon simpan pada lowongan yang kamu minati.'
              : query ? 'Coba kata kunci lain atau lihat semua lowongan.' : 'Belum ada lowongan aktif.'}
        </Text>
        {!busy && savedOnly ? <PrimaryButton title="Cari lowongan" variant="secondary" onPress={onBrowse} /> : null}
        {!busy && query ? <PrimaryButton title="Lihat semua lowongan" variant="secondary" onPress={clearSearch} /> : null}
      </View>}
      renderItem={({ item }) => {
        const publication = savedOnly ? vacancyStatus({ ...item, matching: null }) : null;
        const status = ['closed', 'expired', 'full'].includes(publication?.kind) ? publication : vacancyStatus(item);
        return <View style={styles.row}>
          <Pressable accessibilityRole="button" style={({ pressed }) => [styles.rowLink, pressed && styles.pressed]} onPress={() => navigation.navigate('VacancyDetail', { id: item.id })}>
            <View style={styles.companyMark}><AppIcon name="briefcase" size={21} /></View>
            <View style={styles.rowCopy}>
              <Text numberOfLines={2} style={styles.title}>{item.title}</Text>
              <Text style={styles.company}>{item.nama_industri}</Text>
              <Text style={styles.note}>{item.lokasi || item.kota_domisili} · {workModes[item.tipe_kerja] || 'Sistem kerja belum diisi'}</Text>
              <View style={styles.meta}>
                <View style={styles.status}><AppIcon name={status.icon} size={14} color={status.tone === 'success' ? colors.successText : status.tone === 'warning' ? colors.accentWarmText : colors.textSecondary} /><Text style={[styles.statusLabel, status.tone === 'success' ? styles.successText : status.tone === 'warning' ? styles.warningText : styles.neutralText]}>{status.label}</Text></View>
                {own ? <Text style={styles.matchLabel}>Kuota {item.remaining_quota}/{item.kuota}</Text> : <Text style={styles.matchLabel}>{item.matching.match_rate.toFixed(2)}% cocok</Text>}
              </View>
              <Text style={styles.deadline}>Tenggat {formatDeadline(item.tenggat_waktu)}</Text>
              {item.uang_saku != null ? <Text style={styles.note}>{formatAllowance(item.uang_saku)}</Text> : null}
            </View>{own ? <AppIcon name="next" size={18} color={colors.textMuted} /> : null}
          </Pressable>
          {!own ? <VacancyBookmarkButton title={item.title} bookmarked={item.bookmarked ?? false}
            busy={savingId === item.id} disabled={busy || savingId !== null} onPress={() => toggleBookmark(item)} /> : null}
        </View>;
      }}
      ListFooterComponent={hasMore ? <PrimaryButton title="Muat berikutnya" onPress={() => load(items.length)} loading={busy} disabled={savingId !== null} /> : null} />
  </SafeAreaView>;
}
const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  content: { paddingHorizontal: spacing.lg, paddingTop: spacing.md, paddingBottom: spacing.xl },
  header: { gap: spacing.md, paddingBottom: spacing.md },
  searchBar: { ...surfaces.control, flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingLeft: spacing.md, paddingRight: spacing.xs, paddingVertical: spacing.xs },
  searchInput: { flex: 1, minWidth: 0, minHeight: 44, paddingVertical: spacing.xs, fontSize: typography.bodyMedium.fontSize, color: colors.textPrimary },
  searchButton: { width: 44, height: 44, borderRadius: borderRadius.md, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primary },
  clearButton: { width: 44, height: 44, justifyContent: 'center', alignItems: 'center' },
  empty: { ...surfaces.card, gap: spacing.sm },
  listTitle: typography.titleMedium,
  row: { ...surfaces.card, flexDirection: 'row', alignItems: 'flex-start', marginBottom: spacing.sm, gap: spacing.sm },
  rowLink: { flex: 1, flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm },
  rowCopy: { flex: 1, gap: spacing.xs },
  companyMark: { ...surfaces.icon, width: 40, height: 40 },
  company: { ...typography.bodySmall, color: colors.textSecondary, fontWeight: '600' },
  title: { ...typography.titleSmall, fontWeight: '700' },
  body: typography.bodyMedium,
  note: typography.bodySmall,
  meta: { flexDirection: 'row', alignItems: 'center', columnGap: 12, rowGap: 5, flexWrap: 'wrap', paddingTop: 3 },
  status: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, flexShrink: 1, paddingVertical: spacing.xs, paddingHorizontal: spacing.sm, backgroundColor: colors.surfaceElevated, borderRadius: borderRadius.full },
  statusLabel: { ...typography.bodySmall, fontWeight: '700', flexShrink: 1 },
  successText: { color: colors.successText },
  warningText: { color: colors.accentWarmText },
  neutralText: { color: colors.textSecondary },
  matchLabel: { ...typography.bodySmall, color: colors.primary, fontWeight: '700' },
  deadline: typography.bodySmall,
  error: { ...typography.bodyMedium, color: colors.dangerText },
  pressed: { opacity: 0.75 },
});
