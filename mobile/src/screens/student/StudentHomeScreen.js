import React, { useCallback, useRef, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import AppIcon from '../../components/common/AppIcon';
import BrandLogo from '../../components/common/BrandLogo';
import StudentAvatar from '../../components/common/StudentAvatar';
import { useAuthStore } from '../../store/useAuthStore';
import api from '../../api/axiosClient';
import { getStudentNextStep } from '../../utils/studentHome';
import { borderRadius, colors, spacing } from '../../utils/theme';

function Shortcut({ icon, title, detail, onPress }) {
  return <Pressable accessibilityRole="button" onPress={onPress}
    style={({ pressed }) => [styles.shortcut, pressed && styles.pressed]}>
    <View style={styles.shortcutIcon}><AppIcon name={icon} size={21} /></View>
    <View style={styles.shortcutCopy}>
      <Text style={styles.shortcutTitle}>{title}</Text>
      <Text style={styles.caption}>{detail}</Text>
    </View>
    <AppIcon name="next" size={18} color={colors.textMuted} />
  </Pressable>;
}

export default function StudentHomeScreen({ navigation }) {
  const name = useAuthStore(state => state.user?.nama);
  const firstName = name?.trim().split(/\s+/)[0] || 'Siswa';
  const [activity, setActivity] = useState(null);
  const [loading, setLoading] = useState(true);
  const request = useRef(null);

  const load = useCallback(async () => {
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setLoading(true);
    const options = { signal: controller.signal };
    const [works, lessons] = await Promise.allSettled([
      api.get('/portfolios/mine', options),
      api.get('/ai/modules', options),
    ]);
    if (controller.signal.aborted) return;
    setActivity({
      portfolio: works.status === 'fulfilled' ? works.value.data : null,
      modules: lessons.status === 'fulfilled' ? lessons.value.data.items : null,
    });
    setLoading(false);
  }, []);
  useFocusEffect(useCallback(() => {
    load();
    return () => request.current?.abort();
  }, [load]));

  const portfolio = activity?.portfolio;
  const summary = portfolio?.summary;
  const worksDetail = summary?.revision > 0 ? summary.revision + ' perlu perbaikan'
    : summary?.pending > 0 ? summary.pending + ' menunggu penilaian'
      : summary?.approved > 0 ? summary.approved + ' disetujui guru' : 'Lihat pengajuan dan penilaian';
  const step = getStudentNextStep(portfolio, activity?.modules);
  const hasLoadError = activity && (!portfolio || !activity.modules);

  return <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
    <ScrollView contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={loading && activity !== null} onRefresh={load} colors={[colors.primary]} tintColor={colors.primary} />}>
      <View style={styles.topbar}>
        <BrandLogo size={30} />
        <Pressable accessibilityRole="button" accessibilityLabel="Buka profil" onPress={() => navigation.navigate('Profil')}>
          <StudentAvatar size={44} />
        </Pressable>
      </View>

      <Text accessibilityRole="header" style={styles.greeting}>Halo, {firstName}.</Text>

      <View style={styles.section}>
        <Text accessibilityRole="header" style={styles.heading}>Langkah berikutnya</Text>
        {loading ? <View style={styles.loading}>
          <Text accessibilityLiveRegion="polite" style={styles.body}>Memeriksa aktivitasmu…</Text>
        </View> : <Pressable accessibilityRole="button" onPress={() => navigation.navigate(...step.destination)}
          style={({ pressed }) => [styles.feature, pressed && styles.featurePressed]}>
          <View style={styles.featureMain}>
            <View style={styles.featureIcon}><AppIcon name={step.icon} size={23} color={colors.white} /></View>
            <View style={styles.featureCopy}>
              <Text style={styles.featureTitle}>{step.title}</Text>
              <Text style={styles.featureDetail}>{step.detail}</Text>
            </View>
          </View>
          <View style={styles.featureAction}>
            <Text style={styles.featureLabel}>{step.action}</Text>
            <AppIcon name="arrow" size={19} />
          </View>
        </Pressable>}
        {!loading && hasLoadError ? <View style={styles.loadError}>
          <Text accessibilityLiveRegion="polite" style={styles.body}>Sebagian aktivitas belum dapat dimuat.</Text>
          <Pressable accessibilityRole="button" style={styles.textAction} onPress={load}>
            <Text style={styles.link}>Coba lagi</Text>
          </Pressable>
        </View> : null}
      </View>

      <View style={styles.section}>
        <Text accessibilityRole="header" style={styles.heading}>Akses cepat</Text>
        <View style={styles.rows}>
          <Shortcut icon="folder" title="Karya saya" detail={worksDetail}
            onPress={() => navigation.navigate('PortofolioTab', { view: 'projects', workStatus: '' })} />
          <Shortcut icon="briefcase" title="Lamaran saya" detail="Cek status dan catatan seleksi"
            onPress={() => navigation.navigate('Eksplorasi', { view: 'applications' })} />
          <Shortcut icon="book" title="Materi belajar" detail="Buka riwayat materi dan latihan"
            onPress={() => navigation.navigate('AIMentor')} />
        </View>
      </View>

      {portfolio ? <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text accessibilityRole="header" style={[styles.heading, styles.flex]}>Keterampilan yang dinilai guru</Text>
          <Pressable accessibilityRole="button" accessibilityLabel="Lihat semua keterampilan" style={styles.textAction}
            onPress={() => navigation.navigate('PortofolioTab', { view: 'skills' })}>
            <Text style={styles.link}>Lihat semua</Text>
          </Pressable>
        </View>
        {portfolio.skills.length ? <View style={styles.rows}>
          {portfolio.skills.slice(0, 3).map(skill => <View key={skill.id} style={styles.skill}>
            <Text style={[styles.body, styles.flex]}>{skill.nama_skill}</Text>
            <Text style={styles.score}>{skill.proficiency}<Text style={styles.caption}>/100</Text></Text>
          </View>)}
        </View> : <Text style={styles.body}>Belum ada keterampilan yang dinilai.</Text>}
      </View> : null}
    </ScrollView>
  </SafeAreaView>;
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  content: { paddingHorizontal: spacing.lg, paddingTop: spacing.md, paddingBottom: spacing.xl, gap: spacing.lg },
  topbar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  greeting: { color: colors.textPrimary, fontSize: 32, lineHeight: 40, fontWeight: '700', letterSpacing: -0.8 },
  section: { gap: spacing.sm },
  heading: { color: colors.textPrimary, fontSize: 17, lineHeight: 23, fontWeight: '700' },
  body: { color: colors.textSecondary, fontSize: 14, lineHeight: 22 },
  caption: { color: colors.textMuted, fontSize: 13, lineHeight: 20 },
  feature: { backgroundColor: colors.primary, borderRadius: borderRadius.xl, padding: spacing.md, gap: spacing.md },
  featurePressed: { backgroundColor: colors.primaryDark },
  featureMain: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  featureIcon: { width: 42, height: 42, borderRadius: borderRadius.md, backgroundColor: colors.primaryDark, alignItems: 'center', justifyContent: 'center' },
  featureCopy: { flex: 1, gap: spacing.xs },
  featureTitle: { color: colors.white, fontSize: 20, lineHeight: 28, fontWeight: '700' },
  featureDetail: { color: colors.onPrimaryMuted, fontSize: 14, lineHeight: 21 },
  featureAction: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm, minHeight: 44, paddingHorizontal: 14, paddingVertical: 8, borderRadius: borderRadius.sm, backgroundColor: colors.background },
  featureLabel: { color: colors.primaryDark, fontSize: 14, lineHeight: 21, fontWeight: '700', flex: 1 },
  loading: { padding: spacing.md, minHeight: 104, justifyContent: 'center', backgroundColor: colors.surfaceElevated, borderRadius: borderRadius.xl },
  loadError: { alignItems: 'flex-start' },
  rows: { borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.border },
  shortcut: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 65, paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.border },
  shortcutIcon: { width: 36, height: 36, justifyContent: 'center', alignItems: 'center', borderRadius: borderRadius.sm, backgroundColor: colors.primaryLight },
  shortcutCopy: { flex: 1, gap: 2 },
  shortcutTitle: { color: colors.textPrimary, fontSize: 15, lineHeight: 21, fontWeight: '600' },
  pressed: { opacity: 0.65 },
  sectionHeader: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, alignItems: 'center' },
  flex: { flex: 1, flexBasis: 115 },
  textAction: { minHeight: 44, justifyContent: 'center' },
  link: { color: colors.primary, fontSize: 13, lineHeight: 20, fontWeight: '700' },
  skill: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', columnGap: 12, paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.border },
  score: { color: colors.primary, fontSize: 16, lineHeight: 23, fontWeight: '700' },
});
