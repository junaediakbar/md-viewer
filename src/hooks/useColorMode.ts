import { useState, useEffect, useCallback } from 'react';
import { ColorMode } from '../types';
import { getCachedPreferences, loadPreferences, setPreference } from '../lib/preferences';

function resolveIsDark(mode: ColorMode['mode']): boolean {
  if (mode === 'dark') return true;
  if (mode === 'light') return false;
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
}

function applyDarkClass(isDark: boolean) {
  document.documentElement.classList.toggle('dark', isDark);
}

export function useColorMode() {
  const [colorMode, setColorModeState] = useState<ColorMode>(() => {
    const cached = getCachedPreferences().colorMode;
    applyDarkClass(resolveIsDark(cached.mode));
    return cached;
  });
  const [isDark, setIsDark] = useState(() => resolveIsDark(getCachedPreferences().colorMode.mode));

  useEffect(() => {
    loadPreferences().then((prefs) => {
      setColorModeState(prefs.colorMode);
      const dark = resolveIsDark(prefs.colorMode.mode);
      setIsDark(dark);
      applyDarkClass(dark);
    });
  }, []);

  useEffect(() => {
    if (colorMode.mode === 'system') {
      const media = window.matchMedia('(prefers-color-scheme: dark)');
      const handleChange = () => {
        const dark = media.matches;
        setIsDark(dark);
        applyDarkClass(dark);
      };

      handleChange();
      media.addEventListener('change', handleChange);
      return () => media.removeEventListener('change', handleChange);
    }

    const dark = colorMode.mode === 'dark';
    setIsDark(dark);
    applyDarkClass(dark);
  }, [colorMode]);

  const setColorMode = useCallback(async (mode: ColorMode['mode']) => {
    const newMode: ColorMode = { mode };
    setColorModeState(newMode);
    await setPreference('colorMode', newMode);
  }, []);

  const toggleDarkMode = useCallback(() => {
    setColorMode(isDark ? 'light' : 'dark');
  }, [isDark, setColorMode]);

  return {
    isDark,
    colorMode,
    setColorMode,
    toggleDarkMode,
  };
}
