import { createContext, useContext } from 'react';

// Context and hook live apart from the provider component so fast refresh works (CQ-002).
export interface AdminThemeContextType {
  isDark: boolean;
  toggleTheme: () => void;
}

export const AdminThemeContext = createContext<AdminThemeContextType>({
  isDark: false,
  toggleTheme: () => {},
});

export const useAdminTheme = () => useContext(AdminThemeContext);
