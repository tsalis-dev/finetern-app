import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Image, StyleSheet, Text, View } from 'react-native';
import api from '../../api/axiosClient';
import FormScreen from '../../components/common/FormScreen';
import EvidencePreviewModal from '../../components/common/EvidencePreviewModal';
import { SkeletonDetail } from '../../components/common/Skeleton';
import { PortfolioProfileHero, ProfileWorkCard } from '../../components/common/PortfolioProfile';
import PrimaryButton from '../../components/common/PrimaryButton';
import useApplicationDetail from '../../hooks/useApplicationDetail';
import { openApplicationEvidence, openProjectLink } from '../../utils/portfolioEvidence';
import { borderRadius, colors, spacing, surfaces, typography } from '../../utils/theme';

export default function CandidateProfileScreen({ route, navigation }) {
  const { id, fromApplication } = route.params;
  const { data, busy, error, run, refresh } = useApplicationDetail(id);
  const profile = data?.can_view_evidence ? data.profile : null;
  const [photoUri, setPhotoUri] = useState(null);
  const [photoFailed, setPhotoFailed] = useState(false);
  const [preview, setPreview] = useState(null);

  useEffect(() => {
    setPhotoUri(null);
    setPhotoFailed(false);
    if (!data?.can_view_evidence || !profile?.has_photo) return;
    const controller = new AbortController();
    api.get(`/applications/${id}/photo`, { signal: controller.signal })
      .then(result => {
        if (!controller.signal.aborted && typeof result.data === 'string') setPhotoUri(result.data);
      })
      .catch(() => {});
    return () => controller.abort();
  }, [id, data?.can_view_evidence, profile?.has_photo]);

  const openApplication = () => {
    if (fromApplication) navigation.goBack();
    else navigation.navigate('ApplicationDetail', { id });
  };
  const avatar = photoUri && !photoFailed ? (
    <View accessible={false} style={styles.avatar}>
      <Image accessible={false} source={{ uri: photoUri }} style={styles.avatarImage} onError={() => setPhotoFailed(true)} />
    </View>
  ) : undefined;

  return <FormScreen title="Profil pelamar" onBack={() => navigation.goBack()}>
    {error ? <View style={styles.section}>
      <Text accessibilityLiveRegion="polite" style={styles.error}>{error}</Text>
      <PrimaryButton title="Muat ulang profil" variant="secondary" onPress={refresh} loading={busy} />
    </View> : null}
    {!data && busy ? <SkeletonDetail label="Memuat profil pelamar" /> : null}
    {data && !profile ? <View style={styles.section}>
      <Text style={typography.bodyMedium}>Profil dan karya pelamar tersedia selama persetujuan berbagi untuk lamaran ini aktif.</Text>
    </View> : null}
    {profile ? <>
      <PortfolioProfileHero profile={profile} avatar={avatar} />
      {profile.biodata ? <View style={styles.section}>
        <Text accessibilityRole="header" style={typography.titleSmall}>Biodata pelamar</Text>
        <Text selectable style={typography.bodyMedium}>{profile.biodata}</Text>
      </View> : null}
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
            onPress={() => run(() => openApplicationEvidence(id, work.id, work.evidence_type, image => setPreview({ ...image, title: work.title })))} /> : null}
        </ProfileWorkCard>)}
        {!data.shared_portfolios.length ? <View style={styles.section}>
          <Text style={typography.bodyMedium}>Belum ada bukti karya yang tersedia untuk lamaran ini.</Text>
        </View> : null}
      </View>
    </> : null}
    {data ? <PrimaryButton title="Lihat rincian lamaran" variant="outline" onPress={openApplication} /> : null}
    {preview ? <EvidencePreviewModal preview={preview} onClose={() => setPreview(null)} /> : null}
  </FormScreen>;
}

const styles = StyleSheet.create({
  avatar: { width: 66, height: 66, borderRadius: borderRadius.full, overflow: 'hidden', backgroundColor: colors.primaryLight },
  avatarImage: { width: '100%', height: '100%' },
  section: { ...surfaces.card, gap: spacing.sm },
  works: { gap: spacing.sm },
  error: { ...typography.bodyMedium, color: colors.dangerText },
});
