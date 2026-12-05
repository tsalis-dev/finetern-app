import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import AppIcon from './AppIcon';
import BrandLogo from './BrandLogo';
import { borderRadius, colors, spacing, surfaces, typography } from '../../utils/theme';

export function PortfolioProfileHero({ profile, avatar, children }) {
  const initials = profile.nama_lengkap?.trim().split(/\s+/).slice(0, 2)
    .map(word => Array.from(word)[0]).join('').toUpperCase() || 'S';
  const study = [profile.jurusan, profile.kelas && `Kelas ${profile.kelas}`].filter(Boolean).join(' · ');
  return <View style={styles.hero}>
    <View pointerEvents="none" accessible={false} style={styles.watermark}>
      <BrandLogo size={122} color={colors.white} markOnly />
    </View>
    <View style={styles.identity}>
      {avatar || <View accessible={false} style={styles.avatar}><Text style={styles.initials}>{initials}</Text></View>}
      <View style={styles.identityText}>
        <Text accessibilityRole="header" style={styles.name}>{profile.nama_lengkap || 'Siswa'}</Text>
        {profile.sekolah ? <Text style={styles.onHero}>{profile.sekolah}</Text> : null}
        {study ? <Text style={styles.onHero}>{study}</Text> : null}
      </View>
    </View>
    <View style={styles.verified}>
      <AppIcon name="check" size={16} color={colors.white} />
      <Text style={styles.verifiedText}>Siswa terverifikasi</Text>
    </View>
    {children}
  </View>;
}

export function ProfileWorkCard({ work, onPress, children }) {
  const content = <>
    <View style={styles.icon}><AppIcon name="folder" size={21} /></View>
    <View style={styles.workText}>
      <Text style={typography.titleSmall}>{work.title}</Text>
      <View style={styles.workMeta}>
        <Text style={typography.bodySmall}>{work.nama_skill}</Text>
        <Text style={styles.score}>Nilai guru {work.assessed_proficiency}/100</Text>
      </View>
      {work.deskripsi ? <Text numberOfLines={onPress ? 2 : 3} style={typography.bodyMedium}>{work.deskripsi}</Text> : null}
    </View>
  </>;
  return onPress ? <Pressable accessibilityRole="button" accessibilityHint="Buka rincian karya"
    onPress={onPress} style={({ pressed }) => [styles.work, styles.workRow, pressed && styles.pressed]}>
    {content}<AppIcon name="next" size={17} color={colors.textMuted} />
  </Pressable> : <View style={styles.work}>
    <View style={styles.workRow}>{content}</View>
    {children}
  </View>;
}

const styles = StyleSheet.create({
  hero: { ...surfaces.feature, padding: spacing.lg, gap: spacing.md, overflow: 'hidden' },
  watermark: { position: 'absolute', right: -16, top: -12, opacity: 0.08 },
  identity: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  identityText: { flex: 1, gap: spacing.xs },
  name: { ...typography.titleLarge, color: colors.white },
  onHero: { ...typography.bodyMedium, color: colors.onPrimaryMuted },
  avatar: { width: 66, height: 66, borderRadius: borderRadius.full, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primaryLight },
  initials: { ...typography.titleMedium, color: colors.primary },
  verified: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: spacing.xs, paddingVertical: spacing.xs,
    paddingHorizontal: spacing.sm, borderRadius: borderRadius.full, backgroundColor: colors.primaryDark },
  verifiedText: { ...typography.bodySmall, fontWeight: '700', color: colors.white, flexShrink: 1 },
  work: { ...surfaces.card, gap: spacing.sm },
  workRow: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm },
  icon: { ...surfaces.icon, width: 40, height: 40 },
  workText: { flex: 1, gap: spacing.xs },
  workMeta: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: spacing.sm, rowGap: spacing.xs },
  score: { ...typography.bodySmall, color: colors.primary, fontWeight: '700' },
  pressed: { opacity: 0.65 },
});
