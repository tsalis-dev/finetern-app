import React from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import FormScreen from '../../components/common/FormScreen';
import { PortfolioProfileHero, ProfileWorkCard } from '../../components/common/PortfolioProfile';
import PrimaryButton from '../../components/common/PrimaryButton';
import useApplicationDetail from '../../hooks/useApplicationDetail';
import { openApplicationEvidence, openProjectLink } from '../../utils/portfolioEvidence';
import { colors, spacing, surfaces, typography } from '../../utils/theme';

export default function CandidateProfileScreen({ route, navigation }) {
  const { id, fromApplication } = route.params;
  const { data, busy, error, run, refresh } = useApplicationDetail(id);
  const profile = data?.can_view_evidence ? data.profile : null;
  const openApplication = () => {
    if (fromApplication) navigation.goBack();
    else navigation.navigate('ApplicationDetail', { id });
  };
  return <FormScreen title="Profil pelamar" onBack={() => navigation.goBack()}>
    {error ? <View style={styles.section}>
      <Text accessibilityLiveRegion="polite" style={styles.error}>{error}</Text>
      <PrimaryButton title="Muat ulang profil" variant="secondary" onPress={refresh} loading={busy} />
    </View> : null}
    {!data && busy ? <ActivityIndicator accessibilityLabel="Memuat profil pelamar" color={colors.primary} /> : null}
    {data && !profile ? <View style={styles.section}>
      <Text style={typography.bodyMedium}>Profil dan karya pelamar tersedia selama persetujuan berbagi untuk lamaran ini aktif.</Text>
    </View> : null}
    {profile ? <>
      <PortfolioProfileHero profile={profile} />
      <View style={styles.section}>
        <Text accessibilityRole="header" style={typography.titleSmall}>Profil saat melamar</Text>
        <Text style={typography.bodyMedium}>{data.vacancy.title}</Text>
        {profile.email ? <Text selectable style={typography.bodyMedium}>{profile.email}</Text> : null}
      </View>
      <View style={styles.works}>
        <Text accessibilityRole="header" style={typography.titleMedium}>Karya yang dibagikan</Text>
        {data.shared_portfolios.map(work => <ProfileWorkCard key={work.id} work={work}>
          {work.project_url ? <PrimaryButton title="Buka tautan proyek" variant="secondary" disabled={busy}
            onPress={() => run(() => openProjectLink(work.project_url))} /> : null}
          {work.has_evidence ? <PrimaryButton title="Buka bukti berkas" variant="secondary" disabled={busy}
            onPress={() => run(() => openApplicationEvidence(id, work.id, work.evidence_type))} /> : null}
        </ProfileWorkCard>)}
        {!data.shared_portfolios.length ? <View style={styles.section}>
          <Text style={typography.bodyMedium}>Belum ada bukti karya yang tersedia untuk lamaran ini.</Text>
        </View> : null}
      </View>
    </> : null}
    {data ? <PrimaryButton title="Lihat rincian lamaran" variant="outline" onPress={openApplication} /> : null}
  </FormScreen>;
}

const styles = StyleSheet.create({
  section: { ...surfaces.card, gap: spacing.sm },
  works: { gap: spacing.sm },
  error: { ...typography.bodyMedium, color: colors.dangerText },
});
