import React, { useCallback, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import api from '../../api/axiosClient';
import AppIcon from '../../components/common/AppIcon';
import { PortfolioProfileHero, ProfileWorkCard } from '../../components/common/PortfolioProfile';
import PrimaryButton from '../../components/common/PrimaryButton';
import SettingsButton from '../../components/common/SettingsButton';
import StudentAvatar from '../../components/common/StudentAvatar';
import { useAuthStore } from '../../store/useAuthStore';
import { borderRadius, colors, spacing, surfaces, typography } from '../../utils/theme';

function ProfileAction({ label, icon, onPress, disabled, tone = colors.textPrimary }) {
  return <Pressable accessibilityRole="button" accessibilityState={{ disabled: Boolean(disabled) }}
    onPress={onPress} disabled={disabled} style={({ pressed }) => [styles.action, pressed && styles.pressed]}>
    {icon ? <AppIcon name={icon} size={20} color={tone} /> : null}
    <Text style={[styles.actionLabel, { color: tone }]}>{label}</Text>
    <AppIcon name="next" size={17} color={colors.textMuted} />
  </Pressable>;
}

export default function StudentProfileScreen({ navigation }) {
  const user = useAuthStore(state => state.user);
  const refresh = useAuthStore(state => state.refreshProfile);
  const logout = useAuthStore(state => state.logout);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [revision, setRevision] = useState(0);
  const [portfolio, setPortfolio] = useState({ data: null, error: '', loading: true });
  const profile = user?.profile || {};
  const refreshPortfolio = () => setRevision(value => value + 1);
  useFocusEffect(useCallback(() => {
    const controller = new AbortController();
    setPortfolio(previous => ({ ...previous, error: '', loading: true }));
    api.get('/portfolios/mine', { params: { workStatus: 'approved' }, signal: controller.signal })
      .then(({ data }) => {
        if (!controller.signal.aborted) setPortfolio({ data, error: '', loading: false });
      }).catch(failure => {
        if (!controller.signal.aborted) setPortfolio({ data: null, error: failure.message, loading: false });
      });
    return () => controller.abort();
  }, [revision]));
  const works = (portfolio.data?.items || []).filter(item => item.status_verifikasi === 'approved' && !item.legacy
    && item.reviewed_by != null && item.assessed_proficiency != null).slice(0, 3);
  const skills = [...(portfolio.data?.skills || [])].sort((a, b) => b.proficiency - a.proficiency).slice(0, 4);
  const browse = () => navigation.navigate('PortofolioTab', { view: 'projects', workStatus: '' });
  const reload = async () => {
    setRefreshing(true);
    setError('');
    refreshPortfolio();
    try { await refresh(); }
    catch (failure) { setError(failure.message); }
    finally { setRefreshing(false); }
  };
  const confirmLogout = () => Alert.alert('Keluar dari akun?', 'Kamu perlu masuk kembali untuk membuka Finetern.', [
    { text: 'Batal', style: 'cancel' },
    { text: 'Keluar', style: 'destructive', onPress: () => logout().catch(failure => setError(failure.message)) },
  ]);

  return <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
    <ScrollView contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Text accessibilityRole="header" style={styles.title}>Profil</Text>
        <SettingsButton navigation={navigation} />
      </View>
      <PortfolioProfileHero profile={{ ...profile, nama_lengkap: profile.nama_lengkap || user?.nama }} avatar={<StudentAvatar size={66} />}>
        <PrimaryButton title="Edit profil" variant="secondary" onPress={() => navigation.navigate('StudentProfileEdit')} />
      </PortfolioProfileHero>
      <View style={styles.portfolio}>
        <View style={styles.portfolioHeader}>
          <View style={styles.portfolioTitle}>
            <Text accessibilityRole="header" style={typography.titleMedium}>Portofolio</Text>
            {portfolio.data ? <Text style={typography.bodySmall}>{portfolio.data.summary.approved} karya terverifikasi</Text> : null}
          </View>
          <Pressable accessibilityRole="button" style={({ pressed }) => [styles.browse, pressed && styles.pressed]} onPress={browse}>
            <Text style={styles.browseText}>Semua karya</Text><AppIcon name="next" size={16} />
          </Pressable>
        </View>
        {skills.length ? <View style={styles.skills}>
          <Text accessibilityRole="header" style={typography.control}>Keahlian terverifikasi</Text>
          <View style={styles.chips}>{skills.map(skill => <Text style={styles.chip} key={skill.id}>{skill.nama_skill}</Text>)}</View>
        </View> : null}
        {works.map(work => <ProfileWorkCard key={work.id} work={work}
          onPress={() => navigation.navigate('PortfolioDetail', { id: work.id })} />)}
        {portfolio.loading && !portfolio.data ? <ActivityIndicator accessibilityLabel="Memuat portofolio" color={colors.primary} /> : null}
        {portfolio.error ? <View style={styles.section}>
          <Text accessibilityLiveRegion="polite" style={styles.error}>{portfolio.error}</Text>
          <PrimaryButton title="Coba muat ulang karya" variant="secondary" onPress={refreshPortfolio} />
        </View> : null}
        {portfolio.data && !works.length ? <View style={styles.section}>
          <Text style={styles.body}>Karya yang disetujui dan dinilai guru akan tampil di profilmu.</Text>
        </View> : null}
      </View>
      <View style={styles.section}>
        <Text accessibilityRole="header" style={styles.heading}>Biodata</Text>
        <Text style={styles.body}>{profile.biodata || 'Kamu belum menambahkan biodata.'}</Text>
      </View>
      <View style={styles.section}>
        <Text accessibilityRole="header" style={styles.heading}>Identitas terverifikasi</Text>
        {[['NISN', profile.nisn], ['Jurusan', profile.jurusan], ['Kelas', profile.kelas]].map(([label, value]) =>
          <View key={label} style={styles.field}>
            <Text style={styles.fieldLabel}>{label}</Text>
            <Text style={styles.fieldValue}>{value || 'Belum diisi'}</Text>
          </View>)}
        <ProfileAction label="Lihat status verifikasi" icon="school" onPress={() => navigation.navigate('VerificationStatus')} />
      </View>
      <View style={styles.section}>
        <Text accessibilityRole="header" style={styles.heading}>Akun</Text>
        <View style={styles.field}>
          <Text style={styles.fieldLabel}>Email</Text>
          <Text selectable style={styles.fieldValue}>{user?.email || 'Belum diisi'}</Text>
        </View>
        <ProfileAction label={refreshing ? 'Memuat profil…' : 'Muat ulang profil'} disabled={refreshing} onPress={reload} />
        <ProfileAction label="Keluar dari akun" tone={colors.primary} onPress={confirmLogout} />
        {error ? <Text accessibilityLiveRegion="polite" style={styles.error}>{error}</Text> : null}
      </View>
    </ScrollView>
  </SafeAreaView>;
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, gap: spacing.lg },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
  title: typography.display,
  body: typography.bodyMedium,
  portfolio: { gap: spacing.sm },
  portfolioHeader: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: spacing.xs },
  portfolioTitle: { flexShrink: 1, gap: spacing.xs },
  browse: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: spacing.xs, paddingHorizontal: spacing.xs },
  browseText: { ...typography.control, color: colors.primary },
  skills: { ...surfaces.tint, gap: spacing.sm },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  chip: { ...typography.bodySmall, color: colors.primary, backgroundColor: colors.surface,
    borderRadius: borderRadius.full, paddingHorizontal: spacing.sm, paddingVertical: spacing.xs },
  section: { ...surfaces.card, gap: spacing.sm },
  heading: { ...typography.titleSmall, fontWeight: '700' },
  field: { paddingVertical: 6, gap: 3 },
  fieldLabel: typography.bodySmall,
  fieldValue: { ...typography.bodyMedium, color: colors.textPrimary },
  action: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 46, paddingVertical: 8 },
  actionLabel: { ...typography.control, flex: 1 },
  pressed: { opacity: 0.6 },
  error: { ...typography.bodyMedium, color: colors.dangerText },
});
