import { useState } from 'react';
import { AdminThemeContext } from './adminTheme';

export const AdminThemeProvider = ({ children }: { children: React.ReactNode }) => {
  const [isDark, setIsDark] = useState(false); // white by default

  const toggleTheme = () => setIsDark(d => !d);

  return (
    <AdminThemeContext.Provider value={{ isDark, toggleTheme }}>
      {children}
    </AdminThemeContext.Provider>
  );
};
