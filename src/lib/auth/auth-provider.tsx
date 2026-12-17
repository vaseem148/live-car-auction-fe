'use client';

import { useQueryClient } from '@tanstack/react-query';
import {
  createContext,
  type ReactNode,
  use,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { api, applySession, onSessionChange, refreshSession } from '../api/client';
import type { AuthSession, Role, User } from '../api/types';

type AuthState =
  | { status: 'loading'; user: null }
  | { status: 'anonymous'; user: null }
  | { status: 'authenticated'; user: User };

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
  role: Exclude<Role, 'admin'>;
  phone?: string;
  companyName?: string;
}

interface AuthContextValue {
  state: AuthState;
  login(email: string, password: string): Promise<User>;
  register(input: RegisterInput): Promise<User>;
  logout(): Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

/** Refresh a minute before the 15-minute access token expires. */
const REFRESH_MARGIN_SECONDS = 60;

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [state, setState] = useState<AuthState>({ status: 'loading', user: null });
  const [expiresIn, setExpiresIn] = useState<number | null>(null);

  useEffect(() => {
    const unsubscribe = onSessionChange((session) => {
      setState(
        session
          ? { status: 'authenticated', user: session.user }
          : { status: 'anonymous', user: null },
      );
      setExpiresIn(session?.expiresIn ?? null);
    });
    void refreshSession();
    return unsubscribe;
  }, []);

  useEffect(() => {
    if (expiresIn === null) return;
    const delay = Math.max(expiresIn - REFRESH_MARGIN_SECONDS, 10) * 1000;
    const timer = setTimeout(() => void refreshSession(), delay);
    return () => clearTimeout(timer);
  }, [expiresIn, state.user?.id]);

  const startSession = useCallback(
    (session: AuthSession) => {
      queryClient.clear();
      applySession(session);
      return session.user;
    },
    [queryClient],
  );

  const login = useCallback(
    async (email: string, password: string) =>
      startSession(
        await api<AuthSession>('/auth/login', { method: 'POST', body: { email, password } }),
      ),
    [startSession],
  );

  const register = useCallback(
    async (input: RegisterInput) =>
      startSession(await api<AuthSession>('/auth/register', { method: 'POST', body: input })),
    [startSession],
  );

  const logout = useCallback(async () => {
    await api('/auth/logout', { method: 'POST' }).catch(() => undefined);
    applySession(null);
    queryClient.clear();
  }, [queryClient]);

  const value = useMemo(
    () => ({ state, login, register, logout }),
    [state, login, register, logout],
  );
  return <AuthContext value={value}>{children}</AuthContext>;
}

export function useAuth() {
  const context = use(AuthContext);
  if (!context) throw new Error('useAuth must be used inside <AuthProvider>');
  const { state, ...actions } = context;
  return { ...state, ...actions };
}
