import type { FieldErrors } from '@/components/form/validation';
import type { ProblemDetails } from './types';

type TokenGetter = () => string | null;
type UnauthorizedHandler = () => void;

let currentTokenGetter: TokenGetter = () => null;
let currentUnauthorizedHandler: UnauthorizedHandler | null = null;

export function configureApiAuth(
  getToken: TokenGetter,
  onUnauthorized: UnauthorizedHandler | null,
): void {
  currentTokenGetter = getToken;
  currentUnauthorizedHandler = onUnauthorized;
}

export class ApiError extends Error {
  readonly status: number;
  readonly title: string;
  readonly detail: string;
  readonly errorCode?: string;
  readonly traceId?: string;
  readonly fieldErrors: FieldErrors;
  readonly isNetworkError: boolean;

  constructor(options: {
    status: number;
    title: string;
    detail: string;
    errorCode?: string;
    traceId?: string;
    fieldErrors?: FieldErrors;
    isNetworkError?: boolean;
  }) {
    super(options.detail || options.title);
    this.name = 'ApiError';
    this.status = options.status;
    this.title = options.title;
    this.detail = options.detail;
    this.errorCode = options.errorCode;
    this.traceId = options.traceId;
    this.fieldErrors = options.fieldErrors ?? {};
    this.isNetworkError = Boolean(options.isNetworkError);
  }
}

function normalizeFieldKey(rawKey: string): string {
  const cleanKey = rawKey.replace(/^\$\./, '');
  if (!cleanKey) {
    return cleanKey;
  }
  return cleanKey.charAt(0).toLowerCase() + cleanKey.slice(1);
}

function extractFieldErrors(
  errors?: Record<string, string[]>,
): FieldErrors {
  if (!errors || typeof errors !== 'object') {
    return {};
  }

  const mapped: FieldErrors = {};
  for (const [key, messages] of Object.entries(errors)) {
    if (Array.isArray(messages) && messages.length > 0) {
      const normalized = normalizeFieldKey(key);
      mapped[normalized] = messages[0];
    }
  }
  return mapped;
}

function defaultMessageForStatus(status: number): {
  title: string;
  detail: string;
} {
  switch (status) {
    case 400:
      return {
        title: 'Doğrulama hatası',
        detail: 'Girilen bilgileri kontrol edip tekrar deneyin.',
      };
    case 401:
      return {
        title: 'Yetkisiz erişim',
        detail: 'Oturum bilgileriniz doğrulanamadı.',
      };
    case 404:
      return {
        title: 'Kaynak bulunamadı',
        detail: 'İstenen kayıt bulunamadı.',
      };
    case 409:
      return {
        title: 'İşlem çakışması',
        detail: 'İşlem mevcut kayıtlarla çakışıyor.',
      };
    default:
      return {
        title: 'Sunucu hatası',
        detail: 'İstek işlenirken beklenmeyen bir hata oluştu. Tekrar deneyin.',
      };
  }
}

export interface ApiRequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  authRequired?: boolean;
  accessTokenOverride?: string;
}

export async function apiRequest<TResponse>(
  path: string,
  options: ApiRequestOptions = {},
): Promise<TResponse> {
  const {
    method = 'GET',
    body,
    authRequired = true,
    accessTokenOverride,
  } = options;

  const headers: Record<string, string> = {
    Accept: 'application/json, application/problem+json',
  };

  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  if (authRequired) {
    const token = accessTokenOverride ?? currentTokenGetter();
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
  }

  let response: Response;
  try {
    response = await fetch(path, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError({
      status: 0,
      title: 'Bağlantı hatası',
      detail: 'Sunucuya erişilemedi. Bağlantınızı kontrol edip tekrar deneyin.',
      isNetworkError: true,
    });
  }

  if (response.ok) {
    if (response.status === 204) {
      return undefined as TResponse;
    }
    return (await response.json()) as TResponse;
  }

  let problem: ProblemDetails | null = null;
  try {
    const parsed: unknown = await response.json();
    if (parsed && typeof parsed === 'object') {
      problem = parsed as ProblemDetails;
    }
  } catch {
    problem = null;
  }

  if (response.status === 401 && authRequired) {
    currentUnauthorizedHandler?.();
  }

  const fallback = defaultMessageForStatus(response.status);
  throw new ApiError({
    status: problem?.status ?? response.status,
    title: problem?.title ?? fallback.title,
    detail: problem?.detail ?? fallback.detail,
    errorCode: problem?.errorCode,
    traceId: problem?.traceId,
    fieldErrors: extractFieldErrors(problem?.errors),
  });
}
