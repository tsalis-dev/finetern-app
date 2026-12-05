import React, { useCallback, useRef, useState } from 'react';
import { Pressable, RefreshControl, Text, View, StyleSheet } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import api from '../../api/axiosClient';
import AppIcon from '../../components/common/AppIcon';
import ActivityButton from '../../components/common/ActivityButton';
import FormScreen from '../../components/common/FormScreen';
import PrimaryButton from '../../components/common/PrimaryButton';
import { useAuthStore } from '../../store/useAuthStore';
import { colors, spacing, surfaces, typography } from '../../utils/theme';

const shortcuts = [
  ['Validasi', 'check', 'Verifikasi akun', { reviewStatus: 'pending', kind: '' }],
  ['SchoolApplications', 'briefcase', 'Pantau lamaran siswa'],
  ['Profil', 'user', 'Profil guru'],
];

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

  return <FormScreen title={'Halo, ' + (user?.nama?.split(' ')[0] || 'Guru') + '.'} subtitle={user?.sekolah}
    headerAction={<ActivityButton navigation={navigation} />}
    refreshControl={<RefreshControl refreshing={loading && summary !== null} onRefresh={load} colors={[colors.primary]} tintColor={colors.primary} />}>
    {error ? <Text accessibilityLiveRegion="polite" style={styles.error}>{error}</Text> : null}
    <View style={styles.feature}>
      <View style={styles.metrics}>
        {metrics.map(([label, value]) => <View key={label} style={styles.metric}>
          <Text style={styles.metricValue}>{value ?? '…'}</Text>
          <Text style={styles.metricLabel}>{label}</Text>
        </View>)}
      </View>
      <PrimaryButton title={summary?.pending_portfolios > 0 ? `Periksa ${summary.pending_portfolios} karya menunggu` : 'Buka antrean karya'}
        variant="secondary" onPress={() => navigation.navigate('Karya', { reviewStatus: 'pending' })} />
    </View>
    <View style={styles.links}>
      {shortcuts.map(([route, icon, label, params], index) => <Pressable key={route} accessibilityRole="button"
        style={({ pressed }) => [styles.row, index < shortcuts.length - 1 && styles.divider, pressed && styles.pressed]} onPress={() => navigation.navigate(route, params)}>
        <AppIcon name={icon} size={21} />
        <Text style={styles.label}>{label}</Text>
        <AppIcon name="next" size={18} color={colors.textMuted} />
      </Pressable>)}
    </View>
  </FormScreen>;
}

const styles = StyleSheet.create({
  feature: { ...surfaces.feature, gap: spacing.md },
  metrics: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  metric: { flexGrow: 1, flexBasis: '44%', paddingVertical: spacing.xs, gap: spacing.xs },
  metricValue: { ...typography.titleLarge, color: colors.white, fontVariant: ['tabular-nums'] },
  metricLabel: { ...typography.bodyMedium, color: colors.onPrimaryMuted },
  links: { ...surfaces.card, paddingVertical: spacing.xs },
  row: { minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.sm },
  divider: { borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.border },
  label: { ...typography.titleSmall, flex: 1 },
  pressed: { opacity: 0.65 },
  error: { ...typography.bodyMedium, color: colors.dangerText },
});
