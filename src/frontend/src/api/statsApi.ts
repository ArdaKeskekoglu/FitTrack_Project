import { apiRequest } from './client';
import type { ActivityStatsDto, StatsFilterQuery } from './types';

export function getStats(query?: StatsFilterQuery): Promise<ActivityStatsDto> {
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
  const path = queryString ? `/api/stats?${queryString}` : '/api/stats';

  return apiRequest<ActivityStatsDto>(path, {
    method: 'GET',
    authRequired: true,
  });
}
