/**
 * Design tokens — fuente única de verdad para colores, espaciado, radios,
 * tipografía y sombras. Cualquier color en la app debe salir de aquí.
 */

const palette = {
  // Marca
  indigo50:  '#eef2ff',
  indigo100: '#e0e7ff',
  indigo200: '#c7d2fe',
  indigo400: '#818cf8',
  indigo500: '#6366f1',
  indigo600: '#4f46e5',
  indigo700: '#4338ca',
  indigo900: '#312e81',

  // Neutrales
  white:    '#ffffff',
  black:    '#000000',
  slate50:  '#f8fafc',
  slate100: '#f1f5f9',
  slate200: '#e2e8f0',
  slate300: '#cbd5e1',
  slate400: '#94a3b8',
  slate500: '#64748b',
  slate600: '#475569',
  slate700: '#334155',
  slate800: '#1e293b',
  slate900: '#0f172a',
  slate950: '#020617',

  // Estado
  green500: '#22c55e',
  green600: '#16a34a',
  amber500: '#f59e0b',
  red500:   '#ef4444',
  red600:   '#dc2626',
  blue500:  '#3b82f6',

  // Paleta corporativa GIGSfy (logo)
  ink:       '#091413',
  emerald:   '#285A48',
  emeraldHv: '#1f4739',
  jade:      '#408A71',
  mint:      '#B0E4CC',
  mint50:    '#eaf6f0',
};

export const lightColors = {
  bg:           '#f3f8f5',
  bgGradient:   ['#bfe6d4', '#e4f3ec', '#f3f8f5'],
  bgElevated:   palette.white,
  bgInverted:   palette.ink,
  surface:      palette.white,
  surfaceAlt:   '#ebf4ef',
  surfaceHover: '#dcede5',

  text:         palette.slate900,
  textMuted:    palette.slate500,
  textInverted: palette.white,
  textOnBrand:  palette.white,

  border:       '#dfece5',
  borderStrong: '#c3d9ce',
  divider:      '#ebf3ee',

  brand:        palette.emerald,
  brandHover:   palette.emeraldHv,
  brandSoft:    palette.mint50,
  brandSoftFg:  palette.emerald,
  accent:       palette.jade,

  success:      palette.green600,
  successSoft:  '#dcfce7',
  warning:      palette.amber500,
  warningSoft:  '#fef3c7',
  danger:       palette.red600,
  dangerSoft:   '#fee2e2',
  info:         palette.blue500,
  infoSoft:     '#dbeafe',

  overlay:      'rgba(15,23,42,0.55)',
  shadowColor:  palette.ink,

  tabActive:    palette.emerald,
  tabInactive:  'rgba(255,255,255,0.72)',
  tabBarBg:     palette.ink,
  tabBarBorder: 'transparent',

  // Para skeletons
  skeleton:     palette.slate200,
  skeletonHi:   palette.slate100,
};

export const darkColors = {
  bg:           palette.ink,
  bgGradient:   ['#1d4a3b', '#0f251f', palette.ink],
  bgElevated:   '#10211d',
  bgInverted:   palette.white,
  surface:      '#10211d',
  surfaceAlt:   '#18302a',
  surfaceHover: '#214038',

  text:         '#f8fafc',
  textMuted:    palette.slate400,
  textInverted: palette.slate900,
  textOnBrand:  palette.white,

  border:       'rgba(148,163,184,0.18)',
  borderStrong: 'rgba(148,163,184,0.32)',
  divider:      'rgba(148,163,184,0.12)',

  brand:        '#5fb392',
  brandHover:   palette.jade,
  brandSoft:    'rgba(64,138,113,0.22)',
  brandSoftFg:  palette.mint,
  accent:       palette.mint,

  success:      '#4ade80',
  successSoft:  'rgba(34,197,94,0.18)',
  warning:      '#fbbf24',
  warningSoft:  'rgba(245,158,11,0.18)',
  danger:       '#f87171',
  dangerSoft:   'rgba(239,68,68,0.18)',
  info:         '#60a5fa',
  infoSoft:     'rgba(59,130,246,0.18)',

  overlay:      'rgba(0,0,0,0.7)',
  shadowColor:  '#000000',

  tabActive:    palette.emerald,
  tabInactive:  'rgba(255,255,255,0.6)',
  tabBarBg:     '#18302a',
  tabBarBorder: 'transparent',

  skeleton:     palette.slate800,
  skeletonHi:   palette.slate700,
};

export const spacing = {
  none: 0,
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  '2xl': 24,
  '3xl': 32,
  '4xl': 40,
  '5xl': 56,
};

export const radii = {
  none: 0,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 18,
  xl: 22,
  '2xl': 26,
  full: 9999,
};

export const typography = {
  display: { fontFamily: 'Inter_800ExtraBold', fontSize: 32, lineHeight: 38, letterSpacing: -0.6 },
  h1:      { fontFamily: 'Inter_700Bold',      fontSize: 24, lineHeight: 30, letterSpacing: -0.4 },
  h2:      { fontFamily: 'Inter_700Bold',      fontSize: 20, lineHeight: 26, letterSpacing: -0.2 },
  h3:      { fontFamily: 'Inter_600SemiBold',  fontSize: 17, lineHeight: 22 },
  body:    { fontFamily: 'Inter_400Regular',   fontSize: 15, lineHeight: 22 },
  bodyMd:  { fontFamily: 'Inter_500Medium',    fontSize: 15, lineHeight: 22 },
  bodyStr: { fontFamily: 'Inter_600SemiBold',  fontSize: 15, lineHeight: 22 },
  small:   { fontFamily: 'Inter_500Medium',    fontSize: 13, lineHeight: 18 },
  caption: { fontFamily: 'Inter_500Medium',    fontSize: 12, lineHeight: 16, letterSpacing: 0.1 },
  overline:{ fontFamily: 'Inter_700Bold',      fontSize: 11, lineHeight: 14, letterSpacing: 1.1, textTransform: 'uppercase' },
  button:  { fontFamily: 'Inter_700Bold',      fontSize: 15, lineHeight: 20, letterSpacing: 0.2 },
};

export const shadows = {
  light: {
    sm: {
      shadowColor: '#091413', shadowOpacity: 0.06, shadowRadius: 10,
      shadowOffset: { width: 0, height: 3 }, elevation: 2,
    },
    md: {
      shadowColor: '#091413', shadowOpacity: 0.09, shadowRadius: 18,
      shadowOffset: { width: 0, height: 8 }, elevation: 4,
    },
    lg: {
      shadowColor: '#091413', shadowOpacity: 0.2, shadowRadius: 28,
      shadowOffset: { width: 0, height: 12 }, elevation: 8,
    },
  },
  dark: {
    sm: {
      shadowColor: '#000', shadowOpacity: 0.4, shadowRadius: 6,
      shadowOffset: { width: 0, height: 2 }, elevation: 2,
    },
    md: {
      shadowColor: '#000', shadowOpacity: 0.5, shadowRadius: 14,
      shadowOffset: { width: 0, height: 6 }, elevation: 5,
    },
    lg: {
      shadowColor: '#000', shadowOpacity: 0.55, shadowRadius: 28,
      shadowOffset: { width: 0, height: 14 }, elevation: 9,
    },
  },
};

export default { palette, lightColors, darkColors, spacing, radii, typography, shadows };
