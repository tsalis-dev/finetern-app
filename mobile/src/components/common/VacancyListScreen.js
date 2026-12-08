import React, { useCallback, useRef, useState } from 'react';
import { Alert, Text, View, FlatList, ScrollView, Pressable, TextInput, Keyboard, ActivityIndicator, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import api from '../../api/axiosClient';
import { settleVacancyBookmarks, writeVacancyBookmark } from '../../api/vacancyBookmarks';
import ScreenHeader from './ScreenHeader';
import AppIcon from './AppIcon';
import PrimaryButton from './PrimaryButton';
import VacancyBookmarkButton from './VacancyBookmarkButton';
import CompanyAvatar from './CompanyAvatar';
import { MatchBadge } from './MatchRing';
import EmptyState from './EmptyState';
import FilterBottomSheet, { countActiveVacancyFilters } from './FilterBottomSheet';
import { SkeletonList } from './Skeleton';
import { showToast } from '../../store/useToastStore';
import { hapticSelection } from '../../utils/haptics';
import { formatAllowance, formatDeadline, workModes, vacancyStatus } from '../../utils/recruitment';
import { borderRadius, colors, fonts, spacing, surfaces, typography } from '../../utils/theme';

const sortOptions = [['latest', 'Terbaru'], ['match', 'Cocok tertinggi'], ['deadline', 'Tenggat terdekat']];
const workModeOptions = [['', 'Semua sistem'], ...Object.entries(workModes)];

export default function VacancyListScreen({ navigation, own = false, embedded = false, savedOnly = false, onBrowse }) {
  const [input, setInput] = useState(''), [query, setQuery] = useState('');
  const [workMode, setWorkMode] = useState(''), [eligibleOnly, setEligibleOnly] = useState(false), [sort, setSort] = useState('latest');
  const [filterOpen, setFilterOpen] = useState(false);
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
      const params = own || savedOnly
        ? { offset, q: query }
        : { offset, q: query, workMode: workMode || undefined, eligibleOnly: eligibleOnly ? 'true' : undefined, sort };
      const response = await api.get(endpoint, { params });
      if (current !== generation.current) return;
      setItems(previous => offset ? [...previous, ...response.data.items] : response.data.items); setHasMore(response.data.items.length === 20);
    } catch (failure) { if (current === generation.current) setError(failure.message); }
    finally { if (current === generation.current) setBusy(false); }
  }, [own, query, savedOnly, workMode, eligibleOnly, sort]);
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
      showToast(bookmarked ? 'Lowongan disimpan ke Tersimpan.' : 'Dihapus dari daftar Tersimpan.', {
        tone: bookmarked ? 'success' : 'info',
        haptic: false,
      });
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
  const activeFilterCount = countActiveVacancyFilters({ workMode, eligibleOnly, sort });
  const hasFilter = activeFilterCount > 0;
  const clearFilters = () => {
    setWorkMode('');
    setEligibleOnly(false);
    setSort('latest');
  };
  const applyFilters = next => {
    setWorkMode(next.workMode);
    setEligibleOnly(next.eligibleOnly);
    setSort(next.sort);
  };
  const activeSortLabel = sortOptions.find(([key]) => key === sort)?.[1];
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
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterRow}>
            <Pressable accessibilityRole="button" accessibilityLabel={activeFilterCount ? `Filter lowongan, ${activeFilterCount} aktif` : 'Filter dan urutkan lowongan'}
              onPress={() => { hapticSelection(); Keyboard.dismiss(); setFilterOpen(true); }}
              style={[surfaces.pill, styles.filterTrigger, hasFilter && surfaces.selectedPill]}>
              <AppIcon name="sliders" size={16} color={hasFilter ? colors.primary : colors.textSecondary} />
              <Text style={[styles.filterLabel, hasFilter && styles.filterActive]}>Filter</Text>
              {activeFilterCount > 0 ? <View style={styles.filterBadge}><Text style={styles.filterBadgeText}>{activeFilterCount}</Text></View> : null}
            </Pressable>
            <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: eligibleOnly }}
              onPress={() => { hapticSelection(); setEligibleOnly(value => !value); }} style={[surfaces.pill, eligibleOnly && surfaces.selectedPill]}>
              <Text style={[styles.filterLabel, eligibleOnly && styles.filterActive]}>Bisa dilamar</Text>
            </Pressable>
            {sort !== 'latest' && activeSortLabel ? <Pressable accessibilityRole="button" accessibilityLabel={`Hapus urutan ${activeSortLabel}`}
              onPress={() => { hapticSelection(); setSort('latest'); }} style={[surfaces.pill, surfaces.selectedPill, styles.filterTrigger]}>
              <Text style={[styles.filterLabel, styles.filterActive]}>{activeSortLabel}</Text>
              <AppIcon name="close" size={14} color={colors.primary} />
            </Pressable> : null}
            {workMode ? <Pressable accessibilityRole="button" accessibilityLabel={`Hapus filter ${workModes[workMode]}`}
              onPress={() => { hapticSelection(); setWorkMode(''); }} style={[surfaces.pill, surfaces.selectedPill, styles.filterTrigger]}>
              <Text style={[styles.filterLabel, styles.filterActive]}>{workModes[workMode]}</Text>
              <AppIcon name="close" size={14} color={colors.primary} />
            </Pressable> : null}
          </ScrollView>
          <Text accessibilityRole="header" accessibilityLiveRegion="polite" style={styles.listTitle}>
            {query ? `Hasil untuk “${query}”` : eligibleOnly ? 'Lowongan siap dilamar' : 'Lowongan aktif'}
          </Text>
        </>}
        {error ? <><Text accessibilityLiveRegion="polite" style={styles.error}>{error}</Text><PrimaryButton title="Coba lagi" variant="secondary" onPress={() => load()} disabled={busy} /></> : null}
      </View>}
      ListEmptyComponent={error ? null : busy ? <SkeletonList count={3} label="Memuat lowongan" /> : <EmptyState
        kind={savedOnly ? 'saved' : 'vacancy'}
        title={own ? 'Belum ada lowongan' : savedOnly ? 'Simpanan masih kosong' : query || hasFilter ? 'Lowongan tidak ditemukan' : 'Belum ada lowongan aktif'}
        description={own ? 'Terbitkan posisi magang pertamamu untuk menjaring calon siswa SMK.'
          : savedOnly ? 'Ketuk ikon simpan pada lowongan yang kamu minati agar mudah dibuka lagi.'
            : query || hasFilter ? 'Tidak ada lowongan yang cocok dengan pencarian atau filter ini.' : 'Lowongan magang baru dari industri mitra akan tampil di sini.'}>
        {savedOnly ? <PrimaryButton title="Cari lowongan" variant="secondary" onPress={onBrowse} /> : null}
        {(query || hasFilter) ? <PrimaryButton title="Reset pencarian & filter" variant="secondary" onPress={() => { clearSearch(); clearFilters(); }} /> : null}
      </EmptyState>}
      renderItem={({ item }) => {
        const publication = savedOnly ? vacancyStatus({ ...item, matching: null }) : null;
        const status = ['closed', 'expired', 'full'].includes(publication?.kind) ? publication : vacancyStatus(item);
        const skillTags = (item.matching?.requirements || item.requirements || []).slice(0, 3);
        const extraSkills = Math.max(0, (item.matching?.requirements || item.requirements || []).length - skillTags.length);
        return <View style={styles.row}>
          <Pressable accessibilityRole="button" style={({ pressed }) => [styles.rowLink, pressed && styles.pressed]} onPress={() => navigation.navigate('VacancyDetail', { id: item.id })}>
            <CompanyAvatar name={item.nama_industri || item.title} size={44} />
            <View style={styles.rowCopy}>
              <Text numberOfLines={1} style={styles.company}>{item.nama_industri}</Text>
              <Text numberOfLines={2} style={styles.title}>{item.title}</Text>
              <View style={styles.infoList}>
                <View style={styles.infoRow}>
                  <AppIcon name="pin" size={13} color={colors.textMuted} />
                  <Text numberOfLines={1} style={styles.note}>{item.lokasi || item.kota_domisili} · {workModes[item.tipe_kerja] || 'Sistem kerja belum diisi'}</Text>
                </View>
                <View style={styles.infoRow}>
                  <AppIcon name="clock" size={13} color={colors.textMuted} />
                  <Text numberOfLines={1} style={styles.deadline}>Tenggat {formatDeadline(item.tenggat_waktu)}{item.uang_saku != null ? ` · ${formatAllowance(item.uang_saku)}` : ''}</Text>
                </View>
              </View>
              {skillTags.length ? <View style={styles.skillChips}>
                {skillTags.map(req => <Text key={req.skill_id} style={[styles.skillChip, req.meets_requirement && styles.skillChipMet]}>{req.nama_skill}</Text>)}
                {extraSkills > 0 ? <Text style={styles.skillChip}>+{extraSkills}</Text> : null}
              </View> : null}
              <View style={styles.meta}>
                <View style={styles.status}><AppIcon name={status.icon} size={14} color={status.tone === 'success' ? colors.successText : status.tone === 'warning' ? colors.accentWarmText : colors.textSecondary} /><Text style={[styles.statusLabel, status.tone === 'success' ? styles.successText : status.tone === 'warning' ? styles.warningText : styles.neutralText]}>{status.label}</Text></View>
                {own ? <Text style={styles.matchLabel}>Kuota {item.remaining_quota}/{item.kuota}</Text> : <MatchBadge rate={item.matching.match_rate} eligible={item.matching.can_apply} />}
              </View>
            </View>{own ? <AppIcon name="next" size={18} color={colors.textMuted} /> : null}
          </Pressable>
          {!own ? <VacancyBookmarkButton title={item.title} bookmarked={item.bookmarked ?? false}
            busy={savingId === item.id} disabled={busy || savingId !== null} onPress={() => toggleBookmark(item)} /> : null}
        </View>;
      }}
      ListFooterComponent={hasMore ? <PrimaryButton title="Muat berikutnya" onPress={() => load(items.length)} loading={busy} disabled={savingId !== null} /> : null} />
    {!own && !savedOnly ? <FilterBottomSheet visible={filterOpen} workMode={workMode} eligibleOnly={eligibleOnly} sort={sort}
      sortOptions={sortOptions} workModeOptions={workModeOptions} onApply={applyFilters} onClose={() => setFilterOpen(false)} /> : null}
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
  filterRow: { flexDirection: 'row', gap: spacing.sm },
  filterTrigger: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  filterBadge: { minWidth: 20, height: 20, paddingHorizontal: 6, borderRadius: borderRadius.full, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  filterBadgeText: { fontFamily: fonts.bold, fontSize: 11, color: colors.white },
  filterLabel: { ...typography.control, color: colors.textSecondary },
  filterActive: { color: colors.primary, fontFamily: fonts.bold },
  empty: { ...surfaces.card, gap: spacing.sm },
  listTitle: typography.titleMedium,
  row: { ...surfaces.card, flexDirection: 'row', alignItems: 'flex-start', marginBottom: 12, gap: spacing.sm },
  rowLink: { flex: 1, flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  rowCopy: { flex: 1, gap: 5 },
  companyMark: { ...surfaces.icon, width: 40, height: 40 },
  company: { ...typography.bodySmall, fontFamily: fonts.semiBold, color: colors.textSecondary },
  title: { ...typography.titleSmall, fontFamily: fonts.bold, lineHeight: 22 },
  infoList: { gap: 3, paddingTop: 1 },
  infoRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  body: typography.bodyMedium,
  note: { ...typography.bodySmall, flex: 1 },
  skillChips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, paddingTop: 3 },
  skillChip: { ...typography.bodySmall, fontSize: 11, color: colors.textSecondary, backgroundColor: colors.surfaceElevated, paddingHorizontal: 8, paddingVertical: 3, borderRadius: borderRadius.full, overflow: 'hidden' },
  skillChipMet: { backgroundColor: colors.successBg, color: colors.successText, fontFamily: fonts.semiBold },
  meta: { flexDirection: 'row', alignItems: 'center', columnGap: 10, rowGap: 6, flexWrap: 'wrap', paddingTop: 8, marginTop: 4, borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.border },
  status: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, flexShrink: 1, paddingVertical: spacing.xs, paddingHorizontal: spacing.sm, backgroundColor: colors.surfaceElevated, borderRadius: borderRadius.full },
  statusLabel: { ...typography.bodySmall, fontFamily: fonts.bold, flexShrink: 1 },
  successText: { color: colors.successText },
  warningText: { color: colors.accentWarmText },
  neutralText: { color: colors.textSecondary },
  matchLabel: { ...typography.bodySmall, color: colors.primary, fontFamily: fonts.bold },
  deadline: { ...typography.bodySmall, flex: 1 },
  error: { ...typography.bodyMedium, color: colors.dangerText },
  pressed: { opacity: 0.75 },
});
