/**
 * Finetern Design Tokens
 * Burgundy dan permukaan netral hangat untuk alur akademik Finetern.
 */

export const colors = {
  // Grayscale Hierarchy (High-trust, clean)
  white: '#FFFFFF',
  background: '#F5F1EC',
  surface: '#FFFFFF',
  surfaceElevated: '#ECE6DF',
  border: '#E4DCD6',
  borderSubtle: '#E6DFD9',

  textPrimary: '#221B1E',
  textSecondary: '#62585C',
  textMuted: '#786D71',

  // Neutral scale
  neutral: {
    white: '#FFFFFF',
    50: '#F8FAFC',
    100: '#F1F5F9',
    200: '#E2E8F0',
    300: '#CBD5E1',
    400: '#94A3B8',
    500: '#64748B',
    600: '#475569',
    700: '#334155',
    800: '#1E293B',
    900: '#0F172A',
  },

  // Brand Accent
  primary: '#842D3E',
  primaryDark: '#63202D',
  primaryLight: '#F8EDF0',
  primaryBorder: '#E4BCC5',
  onPrimaryMuted: '#F3DDE3',
  accentWarm: '#F0E3CF',
  accentWarmText: '#775321',
  successText: '#276349',
  dangerText: '#A7263D',

  // Role Identifiers
  role: {
    siswa: { text: '#842D3E', bg: '#F8EDF0', border: '#E4BCC5' },
    guru: { text: '#842D3E', bg: '#F8EDF0', border: '#E4BCC5' },
    industri: { text: '#842D3E', bg: '#F8EDF0', border: '#E4BCC5' },
  },
  roleStudent: '#842D3E',
  roleStudentBg: '#F8EDF0',
  roleSchool: '#842D3E',
  roleSchoolBg: '#F8EDF0',
  roleIndustry: '#842D3E',
  roleIndustryBg: '#F8EDF0',

  // Status Colors
  status: {
    success: '#10B981',
    warning: '#F59E0B',
    error: '#EF4444',
    info: '#3B82F6',
  },
  success: '#10B981',
  successBg: '#ECFDF5',
  warning: '#F59E0B',
  warningBg: '#FFFBEB',
  error: '#EF4444',
  errorBg: '#FEF2F2',
  info: '#3B82F6',
  infoBg: '#EFF6FF',
};

export const spacing = {
  none: 0,
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 40,
  '2xl': 40,
  '3xl': 48,
  '4xl': 64,
};

export const borderRadius = {
  none: 0,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  '2xl': 24,
  full: 9999,
};

export const fonts = {
  regular: 'PlusJakartaSans_400Regular',
  medium: 'PlusJakartaSans_500Medium',
  semiBold: 'PlusJakartaSans_600SemiBold',
  bold: 'PlusJakartaSans_700Bold',
};

export const typography = {
  display: {
    fontFamily: fonts.bold,
    fontSize: 30,
    lineHeight: 38,
    letterSpacing: -0.6,
    color: colors.textPrimary,
  },
  titleLarge: {
    fontFamily: fonts.bold,
    fontSize: 24,
    lineHeight: 32,
    color: colors.textPrimary,
  },
  titleMedium: {
    fontFamily: fonts.bold,
    fontSize: 20,
    lineHeight: 28,
    color: colors.textPrimary,
  },
  titleSmall: {
    fontFamily: fonts.semiBold,
    fontSize: 16,
    lineHeight: 24,
    color: colors.textPrimary,
  },
  bodyMedium: {
    fontFamily: fonts.regular,
    fontSize: 14,
    lineHeight: 22,
    color: colors.textSecondary,
  },
  bodySmall: {
    fontFamily: fonts.regular,
    fontSize: 12,
    lineHeight: 18,
    color: colors.textMuted,
  },
  labelBold: {
    fontFamily: fonts.bold,
    fontSize: 12,
    lineHeight: 16,
    textTransform: 'uppercase',
  },
  control: {
    fontFamily: fonts.semiBold,
    fontSize: 14,
    lineHeight: 20,
    color: colors.textPrimary,
  },
};

// Flat, crisp editorial surfaces on warm canvas; reserve elevation only for floating chrome (tab bar, toast, sheets).
const surfaceBorder = { borderWidth: 1, borderColor: colors.border };
export const surfaces = {
  card: {
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    borderRadius: borderRadius.xl,
    backgroundColor: colors.surface,
    padding: spacing.md,
  },
  feature: {
    borderRadius: borderRadius['2xl'],
    backgroundColor: colors.primary,
    padding: spacing.md,
  },
  tint: {
    borderRadius: borderRadius.xl,
    backgroundColor: colors.primaryLight,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.primaryBorder,
  },
  control: { ...surfaceBorder, borderRadius: borderRadius.lg, backgroundColor: colors.surface },
  pill: {
    ...surfaceBorder,
    borderRadius: borderRadius.full,
    backgroundColor: colors.surface,
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  selectedPill: { borderColor: colors.primary, backgroundColor: colors.primaryLight },
  icon: { borderRadius: borderRadius.md, backgroundColor: colors.surfaceElevated, alignItems: 'center', justifyContent: 'center' },
};

export const shadows = {
  none: {
    shadowColor: 'transparent',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0,
    shadowRadius: 0,
    elevation: 0,
  },
  sm: {
    shadowColor: colors.textPrimary,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 3,
    elevation: 1,
  },
  subtle: {
    shadowColor: colors.textPrimary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 1,
  },
  md: {
    shadowColor: colors.textPrimary,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 2,
  },
  card: {
    shadowColor: 'transparent',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0,
    shadowRadius: 0,
    elevation: 0,
  },
  lg: {
    shadowColor: colors.textPrimary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.1,
    shadowRadius: 14,
    elevation: 5,
  },
};
