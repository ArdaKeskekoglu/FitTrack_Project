import { apiRequest } from './client';
import type {
  CreateProgramRequest,
  ProgramDetailDto,
  UpdateProgramRequest,
} from './types';

export function getPrograms(): Promise<ProgramDetailDto[]> {
  return apiRequest<ProgramDetailDto[]>('/api/programs', {
    method: 'GET',
    authRequired: true,
  });
}

export function getProgramById(id: string): Promise<ProgramDetailDto> {
  return apiRequest<ProgramDetailDto>(
    `/api/programs/${encodeURIComponent(id)}`,
    {
      method: 'GET',
      authRequired: true,
    },
  );
}

export function createProgram(
  payload: CreateProgramRequest,
): Promise<ProgramDetailDto> {
  return apiRequest<ProgramDetailDto>('/api/programs', {
    method: 'POST',
    body: payload,
    authRequired: true,
  });
}

export function updateProgram(
  id: string,
  payload: UpdateProgramRequest,
): Promise<ProgramDetailDto> {
  return apiRequest<ProgramDetailDto>(
    `/api/programs/${encodeURIComponent(id)}`,
    {
      method: 'PUT',
      body: payload,
      authRequired: true,
    },
  );
}

export function archiveProgram(id: string): Promise<void> {
  return apiRequest<void>(`/api/programs/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    authRequired: true,
  });
}
