import React, { createContext, useContext, useEffect, useMemo, useState, useCallback } from 'react';
import { Appearance } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { lightColors, darkColors, spacing, radii, typography, shadows } from './tokens';

const STORAGE_KEY = '@gigsfy/theme_mode'; // 'light' | 'dark' | 'system'
const ThemeContext = createContext(null);

export const ThemeProvider = ({ children }) => {
  const [mode, setMode] = useState('system');
  const [systemScheme, setSystemScheme] = useState(Appearance.getColorScheme() || 'light');
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const saved = await AsyncStorage.getItem(STORAGE_KEY);
        if (saved === 'light' || saved === 'dark' || saved === 'system') setMode(saved);
      } catch {}
      setHydrated(true);
    })();
    const sub = Appearance.addChangeListener(({ colorScheme }) => {
      setSystemScheme(colorScheme || 'light');
    });
    return () => sub?.remove?.();
  }, []);

  const persist = useCallback(async (next) => {
    setMode(next);
    try { await AsyncStorage.setItem(STORAGE_KEY, next); } catch {}
  }, []);

  const isDark = mode === 'system' ? systemScheme === 'dark' : mode === 'dark';
  const colors = isDark ? darkColors : lightColors;
  const elev = isDark ? shadows.dark : shadows.light;

  const value = useMemo(() => ({
    mode,
    isDark,
    setMode: persist,
    toggle: () => persist(isDark ? 'light' : 'dark'),
    colors,
    spacing,
    radii,
    typography,
    shadows: elev,
    hydrated,
  }), [mode, isDark, colors, elev, persist, hydrated]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
};

export const useTheme = () => {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme debe usarse dentro de <ThemeProvider>');
  return ctx;
};
