import { apiRequest } from './client';
import type {
  ActivityDto,
  ActivityFilterQuery,
  CreateActivityRequest,
  UpdateActivityRequest,
} from './types';

export function getActivities(
  query?: ActivityFilterQuery,
): Promise<ActivityDto[]> {
  const params = new URLSearchParams();
  const from = query?.from?.trim();
  const to = query?.to?.trim();
  if (from) {
    params.set('from', from);
  }
  if (to) {
    params.set('to', to);
  }

  const queryString = params.toString();
  const path = queryString
    ? `/api/activities?${queryString}`
    : '/api/activities';

  return apiRequest<ActivityDto[]>(path, {
    method: 'GET',
    authRequired: true,
  });
}

export function getActivityById(id: string): Promise<ActivityDto> {
  return apiRequest<ActivityDto>(
    `/api/activities/${encodeURIComponent(id)}`,
    {
      method: 'GET',
      authRequired: true,
    },
  );
}

export function createActivity(
  payload: CreateActivityRequest,
): Promise<ActivityDto> {
  return apiRequest<ActivityDto>('/api/activities', {
    method: 'POST',
    body: payload,
    authRequired: true,
  });
}

export function updateActivity(
  id: string,
  payload: UpdateActivityRequest,
): Promise<ActivityDto> {
  return apiRequest<ActivityDto>(
    `/api/activities/${encodeURIComponent(id)}`,
    {
      method: 'PUT',
      body: payload,
      authRequired: true,
    },
  );
}

export function deleteActivity(id: string): Promise<void> {
  return apiRequest<void>(`/api/activities/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    authRequired: true,
  });
}
