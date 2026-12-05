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

function ShortcutTile({ icon, title, detail, onPress, iconBg = colors.primaryLight, iconColor = colors.primary, highlight = false }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={`${title}. ${detail}`}
    onPress={() => { hapticSelection(); onPress(); }}
    style={({ pressed }) => [styles.tile, pressed && styles.tilePressed]}>
    <View style={[styles.tileIcon, { backgroundColor: iconBg }]}>
      <AppIcon name={icon} size={21} color={iconColor} />
    </View>
    <Text numberOfLines={1} style={styles.tileTitle}>{title}</Text>
    <Text numberOfLines={1} style={[styles.tileCaption, highlight && { color: iconColor, fontFamily: fonts.semiBold }]}>{detail}</Text>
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
  const worksDetail = summary?.revision > 0 ? `${summary.revision} revisi`
    : summary?.pending > 0 ? `${summary.pending} dinilai`
      : summary?.approved > 0 ? `${summary.approved} disetujui` : 'Portofolio';
  const modulesDetail = activity?.modules?.length ? `${activity.modules.length} materi` : 'AI Mentor';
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
        {portfolio ? <FadeInView style={styles.statsStrip}>
          <View style={[styles.statPill, { backgroundColor: colors.successBg }]}>
            <Text style={[styles.statText, { color: colors.successText }]}>{portfolio.skills.length} skill tervalidasi</Text>
          </View>
          <View style={[styles.statPill, { backgroundColor: colors.accentWarm }]}>
            <Text style={[styles.statText, { color: colors.accentWarmText }]}>{summary?.total || 0} karya</Text>
          </View>
          {activity?.modules ? <View style={[styles.statPill, { backgroundColor: colors.primaryLight }]}>
            <Text style={[styles.statText, { color: colors.primary }]}>{activity.modules.length} materi</Text>
          </View> : null}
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
        <View style={styles.tileGrid}>
          <ShortcutTile icon="folder" title="Karya saya" detail={worksDetail} highlight={Boolean(summary?.revision)}
            iconBg={colors.accentWarm} iconColor={colors.accentWarmText}
            onPress={() => navigation.navigate('PortofolioTab', { view: 'projects', workStatus: '' })} />
          <ShortcutTile icon="briefcase" title="Lamaran" detail="Status seleksi"
            iconBg={colors.primaryLight} iconColor={colors.primary}
            onPress={() => navigation.navigate('Eksplorasi', { view: 'applications' })} />
          <ShortcutTile icon="book" title="Materi AI" detail={modulesDetail}
            iconBg={colors.successBg} iconColor={colors.successText}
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
  greetingBlock: { gap: spacing.sm },
  greeting: typography.display,
  statsStrip: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  statPill: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: borderRadius.full },
  statText: { ...typography.bodySmall, fontWeight: '700' },
  section: { gap: spacing.sm },
  heading: { ...typography.titleSmall, fontWeight: '700' },
  body: typography.bodyMedium,
  caption: typography.bodySmall,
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
  loading: { ...surfaces.card, minHeight: 104, justifyContent: 'center' },
  loadError: { alignItems: 'flex-start' },
  rows: { ...surfaces.card, paddingVertical: spacing.xs },
  tileGrid: { flexDirection: 'row', gap: spacing.sm },
  tile: { ...surfaces.card, flex: 1, minHeight: 112, alignItems: 'center', justifyContent: 'center', paddingVertical: 14, paddingHorizontal: 10, gap: 6 },
  tileIcon: { width: 46, height: 46, borderRadius: borderRadius.full, alignItems: 'center', justifyContent: 'center', marginBottom: 2 },
  tileTitle: { ...typography.control, fontSize: 13, textAlign: 'center' },
  tileCaption: { ...typography.bodySmall, fontSize: 11, textAlign: 'center' },
  tilePressed: { opacity: 0.8, transform: [{ scale: 0.97 }] },
  sectionHeader: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, alignItems: 'center' },
  flex: { flex: 1, flexBasis: 115 },
  textAction: { minHeight: 44, justifyContent: 'center' },
  link: { ...typography.control, color: colors.primary },
  skill: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', columnGap: 12, paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.border },
  score: { ...typography.titleSmall, color: colors.primary, fontWeight: '700' },
});
