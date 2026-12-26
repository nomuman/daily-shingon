import type { ReactNode } from 'react';
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { type ViewStyle, type ImageStyle, type TextStyle, useColorScheme } from 'react-native';

import {
  getThemePreference,
  setThemePreference,
  type ThemePreference,
} from '../lib/themePreference';

export type AppFonts = Record<
  'body' | 'bodyMedium' | 'bodyBold' | 'display' | 'displayBold',
  Pick<TextStyle, 'fontFamily' | 'fontWeight'>
>;

export const regularFace = 'LINESeedJP-Regular';
export const boldFace = 'LINESeedJP-Bold';

function lineSeedFonts(regular = regularFace, bold = boldFace): AppFonts {
  return {
    display: { fontFamily: regular },
    displayBold: { fontFamily: bold },
    body: { fontFamily: regular },
    bodyMedium: { fontFamily: regular },
    bodyBold: { fontFamily: bold },
  };
}

const appFonts = lineSeedFonts();
const regularOnly = lineSeedFonts(regularFace, regularFace);
const boldOnly = lineSeedFonts(boldFace, boldFace);

type LoadedFace = [boolean, Error | null];

export function resolveAppFonts(
  [regular, regularError]: LoadedFace,
  [bold, boldError]: LoadedFace,
): AppFonts | 'retry' | null {
  if (regular && bold) return appFonts;
  if (regular && boldError) return regularOnly;
  if (bold && regularError) return boldOnly;
  if (regularError && boldError) return 'retry';
  return null;
}

const radius = { sm: 8, md: 12, lg: 16, xl: 20 };
const spacing = { xs: 6, sm: 10, md: 16, lg: 20, xl: 28 };

export const themeLight = {
  colors: {
    background: '#F7F8FC',
    homeBackground: '#FAF9F4',
    surface: '#FFFFFF',
    surfaceMuted: '#E9EEF7',

    ink: '#122444',
    inkMuted: '#465773',

    accent: '#315FB3',
    accentDark: '#204E98',
    accentSoft: '#DEEAFF',

    success: '#13685C',
    successSoft: '#D9F3F0',

    border: '#D2DBEB',

    shadow: '#122444',

    danger: '#AB293F',
    dangerSoft: '#FBE1E5',
  },
  radius,
  spacing,
  font: appFonts,
};

export const themeDark = {
  colors: {
    background: '#050816',
    homeBackground: '#050816',
    surface: '#0B1230',
    surfaceMuted: '#101A3F',

    ink: '#F5F7FF',
    inkMuted: '#B6C1E6',

    accent: '#7AA7FF',
    accentDark: '#A9CAFF',
    accentSoft: '#162A63',

    success: '#34D2C6',
    successSoft: '#0E2F36',

    border: '#2C4267',

    shadow: '#000000',

    danger: '#FF96A1',
    dangerSoft: '#2A101B',
  },
  radius,
  spacing,
  font: appFonts,
};

const buildCardShadow = (shadowColor: string) => ({
  shadowColor,
  shadowOffset: { width: 0, height: 3 },
  shadowOpacity: 0.055,
  shadowRadius: 9,
  elevation: 3,
});

// Separate exports preserve the original theme API.
export const cardShadowLight = buildCardShadow(themeLight.colors.shadow);
export const cardShadowDark = buildCardShadow(themeDark.colors.shadow);

export type Theme = typeof themeLight;
export type CardShadow = typeof cardShadowLight;
export type { ThemePreference } from '../lib/themePreference';

type ThemeContextValue = {
  theme: Theme;
  cardShadow: CardShadow;
  preference: ThemePreference;
  setPreference: (value: ThemePreference) => void;
  colorScheme: 'light' | 'dark';
  isDark: boolean;
  hydrated: boolean;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);

const resolveScheme = (
  systemScheme: ReturnType<typeof useColorScheme>,
  preference: ThemePreference,
): 'light' | 'dark' => {
  if (preference === 'light' || preference === 'dark') return preference;
  return systemScheme === 'dark' ? 'dark' : 'light';
};

export function ThemeProvider({
  children,
  fonts = appFonts,
}: {
  children: ReactNode;
  fonts?: AppFonts;
}) {
  const systemScheme = useColorScheme();
  const [preference, setPreferenceState] = useState<ThemePreference>('system');
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    let mounted = true;
    getThemePreference()
      .then((saved) => {
        if (!mounted) return;
        setPreferenceState(saved);
        setHydrated(true);
      })
      .catch(() => {
        if (!mounted) return;
        setHydrated(true);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const colorScheme = resolveScheme(systemScheme, preference);
  const theme = useMemo(
    () => ({ ...(colorScheme === 'dark' ? themeDark : themeLight), font: fonts }),
    [colorScheme, fonts],
  );
  const cardShadow = colorScheme === 'dark' ? cardShadowDark : cardShadowLight;

  const setPreference = useCallback((value: ThemePreference) => {
    setPreferenceState(value);
    void setThemePreference(value);
  }, []);

  const value = useMemo(
    () => ({
      theme,
      cardShadow,
      preference,
      setPreference,
      colorScheme,
      isDark: colorScheme === 'dark',
      hydrated,
    }),
    [cardShadow, colorScheme, hydrated, preference, theme, setPreference],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within ThemeProvider');
  }
  return context;
}

export function useThemedStyles<T extends Record<string, ViewStyle | TextStyle | ImageStyle>>(
  factory: (theme: Theme, cardShadow: CardShadow) => T,
): T {
  const { theme, cardShadow } = useTheme();
  return useMemo(() => factory(theme, cardShadow), [cardShadow, factory, theme]);
}
