import React, { useCallback, useRef, useState } from 'react';
import { Pressable, RefreshControl, Text, View, StyleSheet } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import api from '../../api/axiosClient';
import AppIcon from '../../components/common/AppIcon';
import BrandLogo from '../../components/common/BrandLogo';
import ActivityButton from '../../components/common/ActivityButton';
import FormScreen from '../../components/common/FormScreen';
import FadeInView from '../../components/common/FadeInView';
import PrimaryButton from '../../components/common/PrimaryButton';
import { useAuthStore } from '../../store/useAuthStore';
import { formatPersonalGreeting } from '../../utils/greeting';
import { hapticSelection } from '../../utils/haptics';
import { colors, fonts, spacing, surfaces, typography } from '../../utils/theme';

function SchoolBentoCard({ icon, title, detail, onPress, urgent = false, wide = false }) {
  const iconColor = urgent ? colors.primary : colors.textPrimary;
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

export default function SchoolDashboardScreen({ navigation }) {
  const user = useAuthStore(state => state.user);
  const [summary, setSummary] = useState(null);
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
      const response = await api.get('/profile/school-summary', { signal: controller.signal });
      if (!controller.signal.aborted) setSummary(response.data);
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

  const metrics = [
    ['Karya menunggu', summary?.pending_portfolios],
    ['Verifikasi menunggu', summary?.pending_verifications],
    ['Lamaran siswa', summary?.applications_total],
    ['Diterima magang', summary?.applications_accepted],
  ];

  const verifDetail = summary?.pending_verifications > 0 ? `${summary.pending_verifications} menunggu` : 'Antrean akun';
  const appDetail = summary?.applications_total != null ? `${summary.applications_total} lamaran tercatat` : 'Pantau siswa';

  return <FormScreen title={formatPersonalGreeting(user?.nama, 'Guru')} subtitle={user?.sekolah} ambientTop
    headerAction={<ActivityButton navigation={navigation} />}
    refreshControl={<RefreshControl refreshing={loading && summary !== null} onRefresh={load} colors={[colors.primary]} tintColor={colors.primary} />}>
    {error ? <Text accessibilityLiveRegion="polite" style={styles.error}>{error}</Text> : null}
    <FadeInView style={styles.feature}>
      <View pointerEvents="none" accessible={false} style={styles.watermark}>
        <BrandLogo size={126} color={colors.white} markOnly />
      </View>
      <View style={styles.metrics}>
        {metrics.map(([label, value]) => <View key={label} style={styles.metric}>
          <Text style={styles.metricValue}>{value ?? '…'}</Text>
          <Text style={styles.metricLabel}>{label}</Text>
        </View>)}
      </View>
      <PrimaryButton title={summary?.pending_portfolios > 0 ? `Periksa ${summary.pending_portfolios} karya menunggu` : 'Buka antrean karya'}
        variant="secondary" onPress={() => navigation.navigate('Karya', { reviewStatus: 'pending' })} />
    </FadeInView>
    <View style={styles.section}>
      <Text accessibilityRole="header" style={styles.sectionTitle}>Akses cepat</Text>
      <View style={styles.bentoStack}>
        <View style={styles.bentoRow}>
          <SchoolBentoCard icon="check" title="Verifikasi" detail={verifDetail} urgent={Boolean(summary?.pending_verifications > 0)}
            onPress={() => navigation.navigate('Validasi', { reviewStatus: 'pending', kind: '' })} />
          <SchoolBentoCard icon="briefcase" title="Lamaran" detail={appDetail}
            onPress={() => navigation.navigate('SchoolApplications')} />
        </View>
        <SchoolBentoCard icon="user" title="Profil guru" detail="Kelola akun & informasi sekolah" wide
          onPress={() => navigation.navigate('Profil')} />
      </View>
    </View>
  </FormScreen>;
}

const styles = StyleSheet.create({
  feature: { ...surfaces.feature, gap: spacing.md, overflow: 'hidden' },
  watermark: { position: 'absolute', right: -16, top: -12, opacity: 0.08 },
  metrics: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  metric: { flexGrow: 1, flexBasis: '44%', paddingVertical: spacing.xs, gap: spacing.xs },
  metricValue: { ...typography.titleLarge, color: colors.white, fontVariant: ['tabular-nums'] },
  metricLabel: { ...typography.bodyMedium, color: colors.onPrimaryMuted },
  section: { gap: spacing.sm },
  sectionTitle: { ...typography.titleSmall, fontFamily: fonts.bold },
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
  error: { ...typography.bodyMedium, color: colors.dangerText },
});
