import {
  useCallback,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  getCurrentProfile,
  loginUser,
  registerUser,
  updateCurrentProfile,
} from '@/api/authApi';
import { configureApiAuth } from '@/api/client';
import type {
  LoginRequest,
  RegisterRequest,
  UserProfileDto,
} from '@/api/types';
import { AuthContext, type AuthSession } from './authContextStore';
import { useNavigation } from './useNavigation';

export interface AuthProviderProps {
  initialSession?: AuthSession | null;
  children: ReactNode;
}

const SESSION_EXPIRED_NOTICE =
  'Oturumunuzun süresi doldu veya geçersiz. Lütfen tekrar giriş yapın.';

/**
 * Bellek içi oturum yönetimi: JWT yalnızca React state/ref içinde tutulur,
 * kesinlikle localStorage veya sessionStorage'a yazılmaz.
 */
export function AuthProvider({
  initialSession = null,
  children,
}: AuthProviderProps) {
  const { navigate } = useNavigation();
  const [session, setSession] = useState<AuthSession | null>(initialSession);
  const [sessionNotice, setSessionNotice] = useState<string | null>(null);
  const sessionRef = useRef<AuthSession | null>(initialSession);

  const updateSession = useCallback((nextSession: AuthSession | null) => {
    sessionRef.current = nextSession;
    setSession(nextSession);
  }, []);

  const handleUnauthorized = useCallback(() => {
    updateSession(null);
    setSessionNotice(SESSION_EXPIRED_NOTICE);
    navigate('/login');
  }, [navigate, updateSession]);

  useLayoutEffect(() => {
    configureApiAuth(
      () => sessionRef.current?.accessToken ?? null,
      handleUnauthorized,
    );
    return () => {
      configureApiAuth(() => null, null);
    };
  }, [handleUnauthorized]);

  const clearSessionNotice = useCallback(() => {
    setSessionNotice(null);
  }, []);

  const login = useCallback(
    async (request: LoginRequest) => {
      setSessionNotice(null);
      const auth = await loginUser(request);

      try {
        const profile = await getCurrentProfile(auth.accessToken);
        updateSession({
          accessToken: auth.accessToken,
          expiresAtUtc: auth.expiresAtUtc,
          user: profile,
        });
      } catch (error) {
        updateSession(null);
        throw error;
      }
    },
    [updateSession],
  );

  const register = useCallback(
    async (request: RegisterRequest) => {
      setSessionNotice(null);
      const auth = await registerUser(request);
      updateSession({
        accessToken: auth.accessToken,
        expiresAtUtc: auth.expiresAtUtc,
        user: auth.user,
      });
    },
    [updateSession],
  );

  const refreshProfile = useCallback(async (): Promise<UserProfileDto> => {
    const profile = await getCurrentProfile();
    const active = sessionRef.current;
    if (active) {
      updateSession({
        ...active,
        user: profile,
      });
    }
    return profile;
  }, [updateSession]);

  const updateProfile = useCallback(
    async (displayName: string): Promise<UserProfileDto> => {
      const updated = await updateCurrentProfile({ displayName });
      const active = sessionRef.current;
      if (active) {
        updateSession({
          ...active,
          user: updated,
        });
      }
      return updated;
    },
    [updateSession],
  );

  const logout = useCallback(() => {
    updateSession(null);
    setSessionNotice(null);
    navigate('/login');
  }, [navigate, updateSession]);

  const value = useMemo(
    () => ({
      session,
      user: session?.user ?? null,
      accessToken: session?.accessToken ?? null,
      isAuthenticated: Boolean(session?.accessToken),
      sessionNotice,
      clearSessionNotice,
      login,
      register,
      refreshProfile,
      updateProfile,
      logout,
    }),
    [
      session,
      sessionNotice,
      clearSessionNotice,
      login,
      register,
      refreshProfile,
      updateProfile,
      logout,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
