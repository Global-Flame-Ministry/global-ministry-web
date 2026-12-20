import {
  useState,
  useEffect,
  type ReactNode
} from 'react';
import type { NewUserDto } from '../types';
import { storage } from '../utils/storage';
import { authApi } from '../api/authApi';
import { AuthContext } from './useAuthContext';
import { restoreSession, setAccessToken, AUTH_EXPIRED_EVENT } from '../api/authSession';
import { accountApi } from '../api/accountApi';
import { queryClient } from '../queryClient';


export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<NewUserDto | null>(() => storage.getUser());
  // False while a stored session is being restored; guards wait instead of redirecting.
  const [authReady, setAuthReady] = useState(() => storage.getUser() === null);

  // Restore the session on page load: renew the token (single shared refresh), then load the user from /me.
  useEffect(() => {
    const storedUser = storage.getUser();
    if (!storedUser) return;
    let cancelled = false;
    restoreSession(storedUser, async () => (await accountApi.getProfile()).data?.data).then((fresh) => {
      if (cancelled) return;
      if (fresh) {
        storage.setUser(fresh);
        setUser(fresh);
      } else {
        storage.removeUser();
        setUser(null);
      }
      setAuthReady(true);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // The axios interceptor couldn't renew the session: sign out locally.
  useEffect(() => {
    const onExpired = () => {
      queryClient.clear(); // nothing of this member's may show to whoever signs in next
      storage.removeUser();
      setUser(null);
      setAuthReady(true);
    };
    window.addEventListener(AUTH_EXPIRED_EVENT, onExpired);
    return () => window.removeEventListener(AUTH_EXPIRED_EVENT, onExpired);
  }, []);

  const login = (userData: NewUserDto) => {
    queryClient.clear(); // start from a clean cache for the member who just signed in
    storage.setUser(userData);
    setUser(userData);
    setAuthReady(true);
  };

  const logout = async () => {
    setAccessToken(null);
    try {
      await authApi.logout();
    } catch {
      // proceed with local cleanup even if server call fails
    }
    storage.removeUser();
    setUser(null);
    window.location.href = '/login';
  };

  const isAdmin = user?.roles?.includes('Admin') ?? false;
  const isMainAdmin = user?.roles?.includes('SuperAdmin') ?? false;
  const isYouthMember = user?.roles?.includes('YouthMember') ?? false;

  return (
    <AuthContext.Provider value={{
      user,
      isAuthenticated: !!user,
      authReady,
      isAdmin,
      isMainAdmin,
      isYouthMember,
      login,
      logout
    }}>
      {children}
    </AuthContext.Provider>
  );
};
