import React, { useCallback, useRef, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import AppIcon from '../../components/common/AppIcon';
import AmbientHeaderWash from '../../components/common/AmbientHeaderWash';
import BrandLogo from '../../components/common/BrandLogo';
import StudentAvatar from '../../components/common/StudentAvatar';
import ActivityButton from '../../components/common/ActivityButton';
import SkillMeter from '../../components/common/SkillMeter';
import FadeInView from '../../components/common/FadeInView';
import { SkeletonHeroCard } from '../../components/common/Skeleton';
import { useAuthStore } from '../../store/useAuthStore';
import api from '../../api/axiosClient';
import { formatPersonalGreeting } from '../../utils/greeting';
import { hapticSelection } from '../../utils/haptics';
import { getStudentNextStep, getStudentReadiness } from '../../utils/studentHome';
import { borderRadius, colors, fonts, spacing, surfaces, typography } from '../../utils/theme';

function BentoCard({ icon, title, detail, onPress, urgent = false, wide = false, accentIcon = false }) {
  const iconColor = urgent || accentIcon ? colors.primary : colors.textPrimary;
  return <Pressable accessibilityRole="button" accessibilityLabel={`${title}. ${detail}`}
    onPress={() => { hapticSelection(); onPress(); }}
    style={({ pressed }) => [styles.bentoCard, wide && styles.bentoWide, pressed && styles.bentoPressed]}>
    {wide ? <>
      <AppIcon name={icon} size={21} color={iconColor} />
      <View style={styles.bentoWideCopy}>
        <Text numberOfLines={1} style={styles.bentoTitle}>{title}</Text>
        <Text numberOfLines={1} style={[styles.bentoDetail, urgent && styles.bentoUrgent]}>{detail}</Text>
      </View>
      <AppIcon name="next" size={18} color={colors.textMuted} />
    </> : <>
      <View style={styles.bentoTop}>
        <AppIcon name={icon} size={21} color={iconColor} />
        <AppIcon name="next" size={16} color={colors.textMuted} />
      </View>
      <View style={styles.bentoBottom}>
        <Text numberOfLines={1} style={styles.bentoTitle}>{title}</Text>
        <Text numberOfLines={1} style={[styles.bentoDetail, urgent && styles.bentoUrgent]}>{detail}</Text>
      </View>
    </>}
  </Pressable>;
}

export default function StudentHomeScreen({ navigation }) {
  const user = useAuthStore(state => state.user);
  const greeting = formatPersonalGreeting(user?.nama, 'Siswa');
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
  const worksDetail = summary?.revision > 0 ? `${summary.revision} perlu revisi`
    : summary?.pending > 0 ? `${summary.pending} menunggu nilai`
      : summary?.approved > 0 ? `${summary.approved} disetujui guru` : 'Unggah portofolio';
  const modulesDetail = activity?.modules?.length
    ? `${activity.modules.length} materi siap dipelajari`
    : 'Buka modul & latihan AI Mentor';
  const step = getStudentNextStep(portfolio, activity?.modules);
  const readiness = portfolio ? getStudentReadiness(user, portfolio) : null;
  const hasLoadError = activity && (!portfolio || !activity.modules);

  return <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
    <AmbientHeaderWash />
    <ScrollView contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={loading && activity !== null} onRefresh={load} colors={[colors.primary]} tintColor={colors.primary} />}>
      <View style={styles.topbar}>
        <BrandLogo size={30} />
        <View style={styles.topActions}>
          <ActivityButton navigation={navigation} />
          <Pressable accessibilityRole="button" accessibilityLabel="Buka profil" onPress={() => navigation.navigate('Profil')}>
            <StudentAvatar size={44} />
          </Pressable>
        </View>
      </View>

      <View style={styles.greetingBlock}>
        <Text accessibilityRole="header" style={styles.greeting}>{greeting}</Text>
        {portfolio ? <FadeInView style={styles.kpiStrip}>
          <View style={styles.kpiItem}>
            <Text style={styles.kpiValue}>{portfolio.skills.length}</Text>
            <Text style={styles.kpiLabel}>Skill dinilai</Text>
          </View>
          <View style={styles.kpiDivider} />
          <View style={styles.kpiItem}>
            <Text style={styles.kpiValue}>{summary?.total || 0}</Text>
            <Text style={styles.kpiLabel}>Karya</Text>
          </View>
          {activity?.modules ? <>
            <View style={styles.kpiDivider} />
            <View style={styles.kpiItem}>
              <Text style={styles.kpiValue}>{activity.modules.length}</Text>
              <Text style={styles.kpiLabel}>Materi</Text>
            </View>
          </> : null}
        </FadeInView> : null}
      </View>

      <View style={styles.section}>
        <Text accessibilityRole="header" style={styles.heading}>Langkah berikutnya</Text>
        {loading && !activity ? <SkeletonHeroCard label="Memeriksa aktivitasmu" /> : <FadeInView><Pressable accessibilityRole="button" onPress={() => navigation.navigate(...step.destination)}
          style={({ pressed }) => [styles.feature, pressed && styles.featurePressed]}>
          <View pointerEvents="none" accessible={false} style={styles.watermark}>
            <BrandLogo size={118} color={colors.white} markOnly />
          </View>
          <View style={styles.featureMain}>
            <View style={styles.featureIcon}><AppIcon name={step.icon} size={23} color={colors.white} /></View>
            <View style={styles.featureCopy}>
              <Text style={styles.featureTitle}>{step.title}</Text>
              <Text style={styles.featureDetail}>{step.detail}</Text>
            </View>
          </View>
          {readiness ? <View style={styles.readiness} accessible
            accessibilityLabel={`Kesiapan magang ${readiness.completed} dari ${readiness.total}: ${readiness.label}`}>
            <View style={styles.readinessTop}>
              <Text style={styles.readinessLabel}>{readiness.label}</Text>
              <Text style={styles.readinessCount}>{readiness.completed}/{readiness.total}</Text>
            </View>
            <View style={styles.readinessBar}>
              {[0, 1, 2].map(segment => <View key={segment}
                style={[styles.readinessSegment, segment < readiness.completed && styles.readinessSegmentDone]} />)}
            </View>
          </View> : null}
          <View style={styles.featureAction}>
            <Text style={styles.featureLabel}>{step.action}</Text>
            <AppIcon name="arrow" size={19} />
          </View>
        </Pressable></FadeInView>}
        {!loading && hasLoadError ? <View style={styles.loadError}>
          <Text accessibilityLiveRegion="polite" style={styles.body}>Sebagian aktivitas belum dapat dimuat.</Text>
          <Pressable accessibilityRole="button" style={styles.textAction} onPress={load}>
            <Text style={styles.link}>Coba lagi</Text>
          </Pressable>
        </View> : null}
      </View>

      <View style={styles.section}>
        <Text accessibilityRole="header" style={styles.heading}>Akses cepat</Text>
        <View style={styles.bentoStack}>
          <View style={styles.bentoRow}>
            <BentoCard icon="folder" title="Karya saya" detail={worksDetail} urgent={Boolean(summary?.revision)}
              onPress={() => navigation.navigate('PortofolioTab', { view: 'projects', workStatus: '' })} />
            <BentoCard icon="briefcase" title="Lamaran" detail="Status & catatan"
              onPress={() => navigation.navigate('Eksplorasi', { view: 'applications' })} />
          </View>
          <BentoCard icon="book" title="Materi belajar" detail={modulesDetail} wide accentIcon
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
          {portfolio.skills.slice(0, 3).map((skill, index, list) => (
            <SkillMeter key={skill.id} name={skill.nama_skill} score={skill.proficiency}
              subtitle={skill.evidence_count ? `${skill.evidence_count} karya disetujui` : undefined}
              showDivider={index < list.length - 1} />
          ))}
        </View> : <Text style={styles.body}>Belum ada keterampilan yang dinilai.</Text>}
      </View> : null}
    </ScrollView>
  </SafeAreaView>;
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  content: { paddingHorizontal: spacing.lg, paddingTop: spacing.md, paddingBottom: spacing.xl, gap: spacing.lg },
  topbar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  topActions: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  greetingBlock: { gap: 14 },
  greeting: typography.display,
  kpiStrip: { flexDirection: 'row', alignItems: 'center', gap: 18, paddingTop: 2 },
  kpiItem: { gap: 1 },
  kpiValue: { fontFamily: fonts.bold, fontSize: 22, lineHeight: 26, letterSpacing: -0.4, color: colors.textPrimary, fontVariant: ['tabular-nums'] },
  kpiLabel: { fontFamily: fonts.regular, fontSize: 12, lineHeight: 16, color: colors.textSecondary },
  kpiDivider: { width: 1, height: 28, backgroundColor: colors.border },
  section: { gap: spacing.sm },
  heading: { ...typography.titleSmall, fontFamily: fonts.bold },
  body: typography.bodyMedium,
  feature: { ...surfaces.feature, gap: spacing.md, overflow: 'hidden' },
  watermark: { position: 'absolute', right: -14, top: -12, opacity: 0.08 },
  featurePressed: { backgroundColor: colors.primaryDark },
  featureMain: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  featureIcon: { width: 42, height: 42, borderRadius: borderRadius.md, backgroundColor: colors.primaryDark, alignItems: 'center', justifyContent: 'center' },
  featureCopy: { flex: 1, gap: spacing.xs },
  featureTitle: { ...typography.titleMedium, color: colors.white },
  featureDetail: { ...typography.bodyMedium, color: colors.onPrimaryMuted },
  readiness: { gap: 6, paddingTop: 2 },
  readinessTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
  readinessLabel: { fontFamily: fonts.medium, fontSize: 12, color: colors.onPrimaryMuted },
  readinessCount: { fontFamily: fonts.bold, fontSize: 12, color: colors.white, fontVariant: ['tabular-nums'] },
  readinessBar: { flexDirection: 'row', gap: 6 },
  readinessSegment: { flex: 1, height: 5, borderRadius: borderRadius.full, backgroundColor: 'rgba(255, 255, 255, 0.22)' },
  readinessSegmentDone: { backgroundColor: colors.accentWarm },
  featureAction: { ...surfaces.control, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm, minHeight: 44, paddingHorizontal: spacing.md, paddingVertical: spacing.sm },
  featureLabel: { ...typography.control, color: colors.primaryDark, flex: 1 },
  loadError: { alignItems: 'flex-start' },
  rows: { ...surfaces.card, paddingVertical: spacing.xs },
  bentoStack: { gap: 10 },
  bentoRow: { flexDirection: 'row', gap: 10 },
  bentoCard: {
    ...surfaces.card,
    flex: 1,
    minHeight: 108,
    justifyContent: 'space-between',
    padding: 16,
    gap: 14,
  },
  bentoWide: {
    flex: 0,
    minHeight: 68,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-start',
    paddingVertical: 14,
    paddingHorizontal: 16,
    gap: 14,
  },
  bentoTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  bentoBottom: { gap: 2 },
  bentoWideCopy: { flex: 1, gap: 2 },
  bentoTitle: { fontFamily: fonts.semiBold, fontSize: 15, lineHeight: 20, color: colors.textPrimary },
  bentoDetail: { fontFamily: fonts.regular, fontSize: 12, lineHeight: 17, color: colors.textSecondary },
  bentoUrgent: { color: colors.primary, fontFamily: fonts.semiBold },
  bentoPressed: { backgroundColor: colors.surfaceElevated, transform: [{ scale: 0.985 }] },
  sectionHeader: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, alignItems: 'center' },
  flex: { flex: 1, flexBasis: 115 },
  textAction: { minHeight: 44, justifyContent: 'center' },
  link: { ...typography.control, color: colors.primary },
});
