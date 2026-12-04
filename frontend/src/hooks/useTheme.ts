import { useEffect, useState } from 'react';
export type ThemePreference = 'light' | 'dark' | 'system';
export function useTheme() {
  const [preference, setPreference] = useState<ThemePreference>(() => {
    const stored = localStorage.getItem('projectops-theme');
    return stored === 'dark' || stored === 'light' ? stored : 'system';
  });
  const [systemDark, setSystemDark] = useState(
    () => matchMedia('(prefers-color-scheme: dark)').matches,
  );
  useEffect(() => {
    const media = matchMedia('(prefers-color-scheme: dark)');
    const listener = () => setSystemDark(media.matches);
    media.addEventListener('change', listener);
    return () => media.removeEventListener('change', listener);
  }, []);
  const theme = preference === 'system' ? (systemDark ? 'dark' : 'light') : preference;
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem('projectops-theme', preference);
  }, [theme, preference]);
  return {
    theme,
    preference,
    setPreference,
    toggleTheme: () => setPreference(theme === 'light' ? 'dark' : 'light'),
  };
}
