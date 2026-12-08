import React, { createContext, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { DARK_COLORS, LIGHT_COLORS } from '../theme/theme';

const THEME_KEY = '@study_planner_theme_mode';

const ThemeContext = createContext(null);

export function ThemeProvider({ children }) {
  const [mode, setModeState] = useState('light');

  useEffect(() => {
    AsyncStorage.getItem(THEME_KEY).then((saved) => {
      if (saved === 'dark' || saved === 'light') {
        setModeState(saved);
      }
    });
  }, []);

  async function setMode(nextMode) {
    const resolved = nextMode === 'dark' ? 'dark' : 'light';
    setModeState(resolved);
    await AsyncStorage.setItem(THEME_KEY, resolved);
  }

  async function toggleTheme() {
    await setMode(mode === 'dark' ? 'light' : 'dark');
  }

  const isDark = mode === 'dark';
  const colors = isDark ? DARK_COLORS : LIGHT_COLORS;

  return (
    <ThemeContext.Provider value={{ mode, isDark, colors, setMode, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    return {
      mode: 'light',
      isDark: false,
      colors: LIGHT_COLORS,
      setMode: () => {},
      toggleTheme: () => {},
    };
  }
  return ctx;
}
