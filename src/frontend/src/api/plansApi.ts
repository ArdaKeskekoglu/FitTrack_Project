import { apiRequest } from './client';
import type { CreatePlanRequest, PlanDto, PlanFilterQuery } from './types';

export function getPlans(query?: PlanFilterQuery): Promise<PlanDto[]> {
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
  const path = queryString ? `/api/plans?${queryString}` : '/api/plans';

  return apiRequest<PlanDto[]>(path, {
    method: 'GET',
    authRequired: true,
  });
}

export function createPlan(payload: CreatePlanRequest): Promise<PlanDto> {
  return apiRequest<PlanDto>('/api/plans', {
    method: 'POST',
    body: payload,
    authRequired: true,
  });
}

export function cancelPlan(id: string): Promise<PlanDto> {
  return apiRequest<PlanDto>(`/api/plans/${encodeURIComponent(id)}/cancel`, {
    method: 'POST',
    authRequired: true,
  });
}
