import { apiRequest } from './client';
import type { ActivityDto, CreateActivityRequest } from './types';

export function createActivity(
  payload: CreateActivityRequest,
): Promise<ActivityDto> {
  return apiRequest<ActivityDto>('/api/activities', {
    method: 'POST',
    body: payload,
    authRequired: true,
  });
}
