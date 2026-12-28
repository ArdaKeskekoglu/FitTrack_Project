import { apiRequest } from './client';
import type {
  AuthResponse,
  LoginRequest,
  RegisterRequest,
  UpdateProfileRequest,
  UserProfileDto,
} from './types';

export function registerUser(payload: RegisterRequest): Promise<AuthResponse> {
  return apiRequest<AuthResponse>('/api/auth/register', {
    method: 'POST',
    body: payload,
    authRequired: false,
  });
}

export function loginUser(payload: LoginRequest): Promise<AuthResponse> {
  return apiRequest<AuthResponse>('/api/auth/login', {
    method: 'POST',
    body: payload,
    authRequired: false,
  });
}

export function getCurrentProfile(
  accessTokenOverride?: string,
): Promise<UserProfileDto> {
  return apiRequest<UserProfileDto>('/api/me', {
    method: 'GET',
    authRequired: true,
    accessTokenOverride,
  });
}

export function updateCurrentProfile(
  payload: UpdateProfileRequest,
): Promise<UserProfileDto> {
  return apiRequest<UserProfileDto>('/api/me', {
    method: 'PATCH',
    body: payload,
    authRequired: true,
  });
}
