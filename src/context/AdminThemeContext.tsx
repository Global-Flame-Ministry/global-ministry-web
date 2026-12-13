import { useEffect, useState } from 'react';
import { AdminThemeContext } from './adminTheme';

const KEY = 'gfm_admin_theme';

/**
 * Admin light/dark theme. Dark swaps the colour tokens on <html> (see .admin-dark in index.css),
 * so pages use the same token classes in both themes. The choice is remembered on this device.
 */
export const AdminThemeProvider = ({ children }: { children: React.ReactNode }) => {
  const [isDark, setIsDark] = useState(() => {
    try { return localStorage.getItem(KEY) === 'dark'; } catch { return false; }
  });

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('admin-dark', isDark);
    try { localStorage.setItem(KEY, isDark ? 'dark' : 'light'); } catch { /* private mode */ }
    return () => root.classList.remove('admin-dark'); // leaving admin restores the public theme
  }, [isDark]);

  const toggleTheme = () => setIsDark((d) => !d);

  return <AdminThemeContext.Provider value={{ isDark, toggleTheme }}>{children}</AdminThemeContext.Provider>;
};
