import { apiRequest } from './client';
import type {
  CategoryDto,
  CreateCustomExerciseRequest,
  ExerciseDto,
  ExerciseFilterQuery,
} from './types';

export function getCategories(): Promise<CategoryDto[]> {
  return apiRequest<CategoryDto[]>('/api/categories', {
    method: 'GET',
    authRequired: true,
  });
}

export function getExercises(
  query?: ExerciseFilterQuery,
): Promise<ExerciseDto[]> {
  const params = new URLSearchParams();
  const trimmedSearch = query?.search?.trim();
  if (trimmedSearch) {
    params.set('search', trimmedSearch);
  }
  if (query?.categoryId && query.categoryId > 0) {
    params.set('categoryId', String(query.categoryId));
  }

  const queryString = params.toString();
  const path = queryString ? `/api/exercises?${queryString}` : '/api/exercises';

  return apiRequest<ExerciseDto[]>(path, {
    method: 'GET',
    authRequired: true,
  });
}

export function createCustomExercise(
  payload: CreateCustomExerciseRequest,
): Promise<ExerciseDto> {
  return apiRequest<ExerciseDto>('/api/exercises', {
    method: 'POST',
    body: payload,
    authRequired: true,
  });
}
