import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { AccessibilityInfo, StyleSheet, useColorScheme } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { palettes, type Palette, type Scheme } from './stockmateTheme';

export type ThemeMode = 'system' | 'light' | 'dark';
const STORAGE_KEY = 'stockmate.theme-mode';
type ThemeContext = { colors: Palette; scheme: Scheme; mode: ThemeMode; setMode: (mode: ThemeMode) => void; toggle: () => void; reduceMotion: boolean };
const Context = createContext<ThemeContext | null>(null);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const system = useColorScheme();
  const [mode, setModeState] = useState<ThemeMode>('system');
  const [reduceMotion, setReduceMotion] = useState(false);
  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY).then(value => { if (value === 'light' || value === 'dark' || value === 'system') setModeState(value); }).catch(() => undefined);
    AccessibilityInfo.isReduceMotionEnabled().then(setReduceMotion).catch(() => undefined);
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduceMotion);
    return () => sub.remove();
  }, []);
  const scheme: Scheme = mode === 'system' ? (system === 'dark' ? 'dark' : 'light') : mode;
  const setMode = useCallback((next: ThemeMode) => { setModeState(next); AsyncStorage.setItem(STORAGE_KEY, next).catch(() => undefined); }, []);
  const toggle = useCallback(() => setMode(scheme === 'dark' ? 'light' : 'dark'), [scheme, setMode]);
  const value = useMemo(() => ({ colors: palettes[scheme], scheme, mode, setMode, toggle, reduceMotion }), [scheme, mode, setMode, toggle, reduceMotion]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
export function useAppTheme() { const value = useContext(Context); if (!value) throw new Error('ThemeProvider is missing.'); return value; }
export function useColors() { return useAppTheme().colors; }

/** Small shared style set that depends on the active palette. */
export function useCommon() {
  const { colors } = useAppTheme();
  return useMemo(() => StyleSheet.create({
    row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
    grow: { flex: 1, minWidth: 0 },
    muted: { color: colors.muted },
    money: { fontFamily: 'InterSemiBold', fontVariant: ['tabular-nums'] },
    divider: { height: 1, backgroundColor: colors.border },
  }), [colors]);
}
