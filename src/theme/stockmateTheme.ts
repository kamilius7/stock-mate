import { MD3DarkTheme, MD3LightTheme, configureFonts } from 'react-native-paper';
import { Platform } from 'react-native';

export type Palette = {
  background: string; surface: string; raised: string; soft: string; border: string;
  text: string; muted: string; primary: string; onPrimary: string;
  accent: string; onAccent: string;
  success: string; sage: string;
  alert: string; warning: string; warningBg: string; error: string; errorBg: string;
  info: string; infoBg: string;
  hero: string; onHero: string; heroMuted: string; heroBar: string;
  navBar: string; navBorder: string; navFab: string; onNavFab: string; navIdle: string; shadow: string;
  scrim: string;
};

// Light: warm paper, ink-black type, one coral accent.
export const lightColors: Palette = {
  background: '#F4F4F1', surface: '#FFFFFF', raised: '#FFFFFF', soft: '#EEEEEA', border: '#E6E6E1',
  text: '#101113', muted: '#686A70', primary: '#101113', onPrimary: '#FFFFFF',
  accent: '#FF765F', onAccent: '#2B1712',
  success: '#17794F', sage: '#E4F3EA',
  alert: '#C4402F', warning: '#C4402F', warningBg: '#FDECE8', error: '#C4402F', errorBg: '#FDECE8',
  info: '#2F6AA0', infoBg: '#E7F0F8',
  hero: '#101113', onHero: '#FFFFFF', heroMuted: '#A9ABB1', heroBar: '#FF765F',
  navBar: '#FFFFFF', navBorder: '#ECECE8', navFab: '#101113', onNavFab: '#FFFFFF', navIdle: '#8B8D93', shadow: '#000000',
  scrim: 'rgba(16,17,19,0.45)',
};
// Dark: near-black canvas, layered charcoal surfaces, softened accents.
export const darkColors: Palette = {
  background: '#0A0A0B', surface: '#141416', raised: '#1C1C1F', soft: '#1F1F23', border: '#2A2A2F',
  text: '#F4F4F5', muted: '#9B9CA5', primary: '#F4F4F5', onPrimary: '#0A0A0B',
  accent: '#FF8A73', onAccent: '#2B1712',
  success: '#5FD3A1', sage: '#10271D',
  alert: '#FF8F7F', warning: '#FF8F7F', warningBg: '#2B1815', error: '#FF8F7F', errorBg: '#2B1815',
  info: '#86B8EA', infoBg: '#14222F',
  hero: '#1C1C1F', onHero: '#F4F4F5', heroMuted: '#9B9CA5', heroBar: '#FF8A73',
  navBar: '#18181B', navBorder: '#2A2A2F', navFab: '#F4F4F5', onNavFab: '#0A0A0B', navIdle: '#868791', shadow: '#000000',
  scrim: 'rgba(0,0,0,0.6)',
};
export type Scheme = 'light' | 'dark';
export const palettes: Record<Scheme, Palette> = { light: lightColors, dark: darkColors };

/** Fixed brand palette for the launch/splash experience — the same in light and dark themes. */
export const authPalette = {
  ink: '#101113',
  gold: '#FFC24B',
  leaf: '#2E9E6B',
  sky: '#DCEEFB',
};

export const categoryPalette = {
  Drinks: '#2F73D9', Food: '#E8782A', Household: '#7A4FC4',
  Airtime: '#D9437B', Toiletries: '#14959A',
};
export const categoryColors: Record<string, string> = {
  ...categoryPalette,
  Pantry: categoryPalette.Food, Dairy: categoryPalette.Food, Bakery: categoryPalette.Food,
};
export const fontFamilies = { body: 'Inter', heading: 'SoraSemiBold', number: 'InterSemiBold' };
export const tokens = {
  spacing: { xs: 4, sm: 8, md: 16, lg: 24, xl: 32 },
  radius: { sm: 10, md: 16, lg: 24, xl: 28 },
  elevation: { flat: 0, raised: 1 },
  type: { body: 18, supporting: 16, section: 22, title: 32, figure: 36 },
  button: { height: 54, radius: 16 },
  contentWidth: 480,
};
export function createTheme(scheme: Scheme, colors: Palette, bodyLoaded: boolean, headingsLoaded = bodyLoaded, reduceMotion = false) {
  const base = scheme === 'dark' ? MD3DarkTheme : MD3LightTheme;
  const system = Platform.select({ ios: 'System', default: 'sans-serif' });
  const body = bodyLoaded ? fontFamilies.body : system;
  const heading = headingsLoaded ? fontFamilies.heading : body;
  return {
    ...base,
    dark: scheme === 'dark',
    roundness: 4,
    colors: { ...base.colors, primary: colors.primary, onPrimary: colors.onPrimary, primaryContainer: colors.soft,
      onPrimaryContainer: colors.text, secondary: colors.muted, secondaryContainer: colors.soft,
      onSecondaryContainer: colors.text, tertiary: colors.info, tertiaryContainer: colors.infoBg,
      onTertiaryContainer: colors.info, background: colors.background, surface: colors.surface,
      surfaceVariant: colors.soft, onSurface: colors.text, onSurfaceVariant: colors.muted,
      surfaceDisabled: colors.soft, onSurfaceDisabled: colors.muted,
      inverseSurface: colors.text, inverseOnSurface: colors.background, inversePrimary: colors.accent,
      outline: colors.border, outlineVariant: colors.border, error: colors.error, errorContainer: colors.errorBg,
      backdrop: colors.scrim,
      elevation: { level0: 'transparent', level1: colors.surface, level2: colors.raised, level3: colors.raised, level4: colors.raised, level5: colors.raised } },
    fonts: { ...configureFonts({ config: {
      bodyLarge: { fontFamily: body, fontSize: 18, lineHeight: 26, letterSpacing: 0 },
      bodyMedium: { fontFamily: body, fontSize: 16, lineHeight: 23, letterSpacing: 0 },
      bodySmall: { fontFamily: body, fontSize: 15, lineHeight: 21, letterSpacing: 0 },
      titleLarge: { fontFamily: heading, fontSize: 22, lineHeight: 30, letterSpacing: -0.4 },
      titleMedium: { fontFamily: heading, fontSize: 18, lineHeight: 26, letterSpacing: -0.2 },
      titleSmall: { fontFamily: heading },
      headlineLarge: { fontFamily: heading, fontSize: 32, lineHeight: 40, letterSpacing: -1 },
      headlineMedium: { fontFamily: heading, fontSize: 28, lineHeight: 36, letterSpacing: -0.7 },
      headlineSmall: { fontFamily: heading },
      displaySmall: { fontFamily: heading, fontSize: 36, lineHeight: 44, letterSpacing: -1 },
      displayMedium: { fontFamily: heading },
      displayLarge: { fontFamily: heading },
      labelLarge: { fontFamily: body, fontSize: 17, lineHeight: 24, letterSpacing: 0 },
      labelMedium: { fontFamily: body, fontSize: 16, lineHeight: 22, letterSpacing: 0 },
      labelSmall: { fontFamily: body, fontSize: 15, lineHeight: 21, letterSpacing: 0 },
    } }), default: { ...base.fonts.default, fontFamily: body, letterSpacing: 0 } },
    animation: { scale: reduceMotion ? 0 : 1 },
  };
}
