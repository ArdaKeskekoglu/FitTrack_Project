export interface RegisterRequest {
  email: string;
  password: string;
  displayName: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface UpdateProfileRequest {
  displayName: string;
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

export interface ProgramExerciseItemDto {
  exerciseId: string;
  categoryId: number;
  categoryName: string;
  name: string;
  isCustom: boolean;
  sortOrder: number;
}

export interface ProgramDetailDto {
  id: string;
  name: string;
  exercises: ProgramExerciseItemDto[];
}

export interface CreateProgramRequest {
  name: string;
  exerciseIds: string[];
}

export interface UpdateProgramRequest {
  name: string;
  exerciseIds: string[];
}

export type PlanStatus = 'Planned' | 'Completed' | 'Cancelled';

export interface PlanDto {
  id: string;
  programId: string;
  programName: string;
  plannedDate: string;
  status: PlanStatus;
}

export interface CreatePlanRequest {
  programId: string;
  plannedDate: string;
}

export interface PlanFilterQuery {
  from?: string;
  to?: string;
}

export interface ActivityItemRequest {
  exerciseId: string;
  sets?: number | null;
  repetitions?: number | null;
}

export interface CreateActivityRequest {
  planId?: string | null;
  activityDate: string;
  title: string;
  notes?: string;
  items: ActivityItemRequest[];
}

export interface ActivityItemDto {
  id: string;
  exerciseId: string;
  exerciseNameSnapshot: string;
  categorySnapshot: string;
  sets: number | null;
  repetitions: number | null;
  sortOrder: number;
}

export interface ActivityDto {
  id: string;
  planId: string | null;
  activityDate: string;
  titleSnapshot: string;
  notes: string;
  items: ActivityItemDto[];
}

export interface ActivityFilterQuery {
  from?: string;
  to?: string;
}

export interface UpdateActivityRequest {
  activityDate: string;
  title: string;
  notes?: string;
  items: ActivityItemRequest[];
}

export interface StatsFilterQuery {
  from?: string;
  to?: string;
}

export interface CategoryDistributionItemDto {
  categoryName: string;
  exerciseItemCount: number;
  activityCount: number;
}

export interface ActivityStatsDto {
  from: string | null;
  to: string | null;
  totalActivities: number;
  totalExerciseItems: number;
  categoryDistribution: CategoryDistributionItemDto[];
}
