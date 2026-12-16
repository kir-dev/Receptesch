import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { apiClient, isApiError, unwrap, unwrapVoid } from '../api/client';
import { loginUrl } from '../api/config';
import type { UserDto } from '../api/types';

/** Lifecycle state of the current authentication session. */
export type AuthStatus = 'loading' | 'authenticated' | 'unauthenticated';

interface AuthContextValue {
  user: UserDto | null;
  status: AuthStatus;
  isAdmin: boolean;
  loginUrl: string;
  login: () => void;
  refresh: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

/**
 * Provides AuthSCH OIDC session authentication state and actions to descendant components.
 *
 * Fetches `/api/users/me` on mount to restore an existing backend session cookie.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserDto | null>(null);
  const [status, setStatus] = useState<AuthStatus>('loading');

  const refresh = useCallback(async () => {
    try {
      const result = await apiClient.GET('/api/users/me');
      const me = unwrap<UserDto>(result);
      setUser(me);
      setStatus('authenticated');
    } catch (error) {
      setUser(null);
      setStatus('unauthenticated');
      if (!isApiError(error) || error.status !== 401) {
        console.error('Failed to fetch current user', error);
      }
    }
  }, []);

  const login = useCallback(() => {
    window.location.assign(loginUrl);
  }, []);

  const logout = useCallback(async () => {
    try {
      const result = await apiClient.POST('/api/auth/logout');
      unwrapVoid(result);
    } catch (error) {
      if (!isApiError(error) || error.status !== 401) {
        console.error('Logout error', error);
      }
    } finally {
      setUser(null);
      setStatus('unauthenticated');
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      status,
      isAdmin: user?.role === 'ADMIN',
      loginUrl,
      login,
      refresh,
      logout,
    }),
    [user, status, login, refresh, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

/**
 * Accesses the current authentication state and session actions.
 *
 * @returns Active {@link AuthContextValue}.
 * @throws Error When called outside an {@link AuthProvider}.
 */
export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}

export { loginUrl };
