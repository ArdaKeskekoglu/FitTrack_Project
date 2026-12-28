import { createContext } from 'react';
import type {
  LoginRequest,
  RegisterRequest,
  UserProfileDto,
} from '@/api/types';

export interface AuthSession {
  accessToken: string;
  expiresAtUtc: string;
  user: UserProfileDto;
}

export interface AuthContextValue {
  session: AuthSession | null;
  user: UserProfileDto | null;
  accessToken: string | null;
  isAuthenticated: boolean;
  sessionNotice: string | null;
  clearSessionNotice: () => void;
  login: (request: LoginRequest) => Promise<void>;
  register: (request: RegisterRequest) => Promise<void>;
  refreshProfile: () => Promise<UserProfileDto>;
  updateProfile: (displayName: string) => Promise<UserProfileDto>;
  logout: () => void;
}

export const AuthContext = createContext<AuthContextValue | null>(null);
