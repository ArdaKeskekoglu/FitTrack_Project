export interface RegisterRequest {
  email: string;
  password: string;
  displayName: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface UserProfileDto {
  id: string;
  email: string;
  displayName: string;
}

export interface AuthResponse {
  accessToken: string;
  expiresAtUtc: string;
  user: UserProfileDto;
}

export interface ProblemDetails {
  type?: string;
  title?: string;
  status?: number;
  detail?: string;
  instance?: string;
  errorCode?: string;
  traceId?: string;
  errors?: Record<string, string[]>;
}

export interface CategoryDto {
  id: number;
  name: string;
}

export interface ExerciseDto {
  id: string;
  categoryId: number;
  categoryName: string;
  name: string;
  description: string;
  isCustom: boolean;
}

export interface ExerciseFilterQuery {
  search?: string;
  categoryId?: number | null;
}

export interface CreateCustomExerciseRequest {
  categoryId: number;
  name: string;
  description?: string;
}
