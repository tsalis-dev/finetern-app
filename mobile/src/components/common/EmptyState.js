import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { colors, spacing, surfaces, typography } from '../../utils/theme';

function SpotArt({ kind }) {
  return <Svg width={84} height={84} viewBox="0 0 84 84" accessible={false}>
    <Circle cx="42" cy="44" r="34" fill={colors.primaryLight} />
    <Circle cx="66" cy="20" r="9" fill={colors.accentWarm} />
    <Circle cx="18" cy="64" r="5" fill={colors.primaryBorder} />
    {kind === 'saved' ? <>
      <Path d="M29 22h26a4 4 0 0 1 4 4v36l-17-10-17 10V26a4 4 0 0 1 4-4Z" fill={colors.surface} stroke={colors.primary} strokeWidth="2.4" strokeLinejoin="round" />
      <Path d="M36 35h12M36 42h8" stroke={colors.accentWarmText} strokeWidth="2.2" strokeLinecap="round" />
    </> : kind === 'portfolio' ? <>
      <Path d="M20 30a4 4 0 0 1 4-4h12l5 5h19a4 4 0 0 1 4 4v21a4 4 0 0 1-4 4H24a4 4 0 0 1-4-4V30Z" fill={colors.surface} stroke={colors.primary} strokeWidth="2.4" strokeLinejoin="round" />
      <Rect x="28" y="38" width="28" height="4" rx="2" fill={colors.accentWarm} />
      <Rect x="28" y="46" width="18" height="4" rx="2" fill={colors.primaryBorder} />
    </> : kind === 'activity' ? <>
      <Path d="M42 22a13 13 0 0 0-13 13v9l-4 5h34l-4-5v-9a13 13 0 0 0-13-13Z" fill={colors.surface} stroke={colors.primary} strokeWidth="2.4" strokeLinejoin="round" />
      <Path d="M37 54a5 5 0 0 0 10 0" stroke={colors.primary} strokeWidth="2.4" strokeLinecap="round" fill="none" />
      <Circle cx="56" cy="27" r="4" fill={colors.primary} />
    </> : kind === 'learning' ? <>
      <Path d="M20 27c8-2 16 0 22 4 6-4 14-6 22-4v29c-8-2-16 0-22 4-6-4-14-6-22-4V27Z" fill={colors.surface} stroke={colors.primary} strokeWidth="2.4" strokeLinejoin="round" />
      <Path d="M42 31v29" stroke={colors.primaryBorder} strokeWidth="2" />
      <Path d="M26 37h10M48 37h10M26 44h8M48 44h8" stroke={colors.accentWarmText} strokeWidth="2" strokeLinecap="round" />
    </> : kind === 'verification' ? <>
      <Path d="M42 20 60 27v14c0 11-7 19-18 23-11-4-18-12-18-23V27l18-7Z" fill={colors.surface} stroke={colors.primary} strokeWidth="2.4" strokeLinejoin="round" />
      <Path d="m34 42 5 5 11-11" stroke={colors.successText} strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </> : <>
      <Rect x="20" y="30" width="44" height="28" rx="6" fill={colors.surface} stroke={colors.primary} strokeWidth="2.4" />
      <Path d="M33 30v-5a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4v5" stroke={colors.primary} strokeWidth="2.4" fill="none" />
      <Path d="M20 42h44" stroke={colors.primaryBorder} strokeWidth="2" />
      <Rect x="38" y="39" width="8" height="6" rx="2" fill={colors.accentWarm} />
    </>}
  </Svg>;
}

export default function EmptyState({ kind = 'vacancy', title, description, children }) {
  return <View style={styles.card}>
    <SpotArt kind={kind} />
    {title ? <Text accessibilityRole="header" style={styles.title}>{title}</Text> : null}
    <Text accessibilityLiveRegion="polite" style={styles.body}>{description}</Text>
    {children ? <View style={styles.actions}>{children}</View> : null}
  </View>;
}

const styles = StyleSheet.create({
  card: { ...surfaces.card, alignItems: 'center', paddingVertical: spacing.xl, paddingHorizontal: spacing.lg, gap: spacing.sm },
  title: { ...typography.titleSmall, fontWeight: '700', textAlign: 'center' },
  body: { ...typography.bodyMedium, textAlign: 'center', maxWidth: 300 },
  actions: { width: '100%', paddingTop: spacing.sm, gap: spacing.sm },
});
