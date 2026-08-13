import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { api, ApiClientError } from '../api/client';
import { clearSession, loadSession, saveSession } from '../services/sessionStorage';
import { SessionTokens, User } from '../types';
import { friendlyError } from '../utils/validation';

interface AuthContextValue {
  user: User | null;
  session: SessionTokens | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  error: string | null;
  clearError: () => void;
  login: (emailOrUsername: string, password: string) => Promise<void>;
  register: (input: {
    fullName: string;
    email: string;
    password: string;
    confirmPassword: string;
  }) => Promise<void>;
  logout: () => Promise<void>;
  getAccessToken: () => string | null;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<SessionTokens | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;

    (async () => {
      try {
        const stored = await loadSession();
        if (!stored) return;
        try {
          const me = await api.me(stored.session.accessToken);
          if (!mounted) return;
          setUser(me.user);
          setSession(stored.session);
          await saveSession(me.user, stored.session);
        } catch {
          await clearSession();
          if (!mounted) return;
          setUser(null);
          setSession(null);
        }
      } finally {
        if (mounted) setIsLoading(false);
      }
    })();

    return () => {
      mounted = false;
    };
  }, []);

  const clearError = useCallback(() => setError(null), []);

  const login = useCallback(async (emailOrUsername: string, password: string) => {
    setError(null);
    try {
      const data = await api.login({ emailOrUsername, password });
      await saveSession(data.user, data.session);
      setUser(data.user);
      setSession(data.session);
    } catch (err) {
      const message =
        err instanceof ApiClientError ? err.message : friendlyError(err, 'Login failed');
      setError(message);
      throw err;
    }
  }, []);

  const register = useCallback(
    async (input: {
      fullName: string;
      email: string;
      password: string;
      confirmPassword: string;
    }) => {
      setError(null);
      try {
        const data = await api.register(input);
        await saveSession(data.user, data.session);
        setUser(data.user);
        setSession(data.session);
      } catch (err) {
        const message =
          err instanceof ApiClientError
            ? err.message
            : friendlyError(err, 'Registration failed');
        setError(message);
        throw err;
      }
    },
    [],
  );

  const logout = useCallback(async () => {
    setError(null);
    const token = session?.accessToken;
    try {
      if (token) {
        await api.logout(token);
      }
    } catch {
      // Always clear local session
    } finally {
      await clearSession();
      setUser(null);
      setSession(null);
    }
  }, [session?.accessToken]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      session,
      isLoading,
      isAuthenticated: Boolean(user && session?.accessToken),
      error,
      clearError,
      login,
      register,
      logout,
      getAccessToken: () => session?.accessToken ?? null,
    }),
    [user, session, isLoading, error, clearError, login, register, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}
