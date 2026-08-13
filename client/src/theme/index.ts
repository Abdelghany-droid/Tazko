export const colors = {
  background: '#F4F7F6',
  surface: '#FFFFFF',
  surfaceMuted: '#E8F0EE',
  primary: '#0F766E',
  primaryDark: '#0B5A54',
  primarySoft: '#CCFBF1',
  text: '#134E4A',
  textMuted: '#5F7A76',
  textInverse: '#FFFFFF',
  border: '#D5E2DF',
  danger: '#B91C1C',
  dangerSoft: '#FEE2E2',
  success: '#047857',
  warning: '#B45309',
  overlay: 'rgba(15, 40, 38, 0.45)',
  completed: '#94A3A0',
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
};

export const radii = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
};

export const typography = {
  brand: {
    fontSize: 34,
    fontWeight: '700' as const,
    letterSpacing: -0.5,
  },
  h1: { fontSize: 28, fontWeight: '700' as const },
  h2: { fontSize: 22, fontWeight: '600' as const },
  body: { fontSize: 16, fontWeight: '400' as const },
  bodyBold: { fontSize: 16, fontWeight: '600' as const },
  caption: { fontSize: 13, fontWeight: '400' as const },
  button: { fontSize: 16, fontWeight: '600' as const },
};
