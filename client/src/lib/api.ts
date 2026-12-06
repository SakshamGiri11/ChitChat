export class ApiClientError extends Error {
  status: number;
  code: string;
  details?: Record<string, string>;

  constructor(
    status: number,
    message: string,
    code = 'API_ERROR',
    details?: Record<string, string>
  ) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

const API_BASE = import.meta.env.VITE_API_URL ? '' : '';
// Using relative '/api' leverages Vite's dev proxy cleanly; if deployed separately, set VITE_API_URL
const RESOLVED_BASE = import.meta.env.PROD && import.meta.env.VITE_API_URL
  ? import.meta.env.VITE_API_URL.replace(/\/$/, '')
  : API_BASE;

export function resolveMediaUrl(url?: string): string {
  if (!url) return '';
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('data:')) {
    return url;
  }
  return `${RESOLVED_BASE}${url.startsWith('/') ? url : `/${url}`}`;
}

let refreshInFlight: Promise<boolean> | null = null;

async function attemptTokenRefresh(): Promise<boolean> {
  if (!refreshInFlight) {
    refreshInFlight = fetch(`${RESOLVED_BASE}/api/auth/refresh`, {
      method: 'POST',
      credentials: 'include',
    })
      .then((res) => res.ok)
      .catch(() => false)
      .finally(() => {
        refreshInFlight = null;
      });
  }
  return refreshInFlight;
}

interface RequestOptions extends RequestInit {
  skipRefresh?: boolean;
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { skipRefresh = false, headers, body, ...rest } = options;

  const isFormData = body instanceof FormData;
  const res = await fetch(`${RESOLVED_BASE}${path}`, {
    credentials: 'include',
    body,
    headers: {
      ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
      ...headers,
    },
    ...rest,
  });

  if (
    res.status === 401 &&
    !skipRefresh &&
    !path.startsWith('/api/auth/login') &&
    !path.startsWith('/api/auth/register') &&
    !path.startsWith('/api/auth/refresh')
  ) {
    const refreshed = await attemptTokenRefresh();
    if (refreshed) {
      return apiRequest<T>(path, { ...options, skipRefresh: true });
    }
  }

  const contentType = res.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await res.json() : null;

  if (!res.ok) {
    const errPayload = data?.error;
    throw new ApiClientError(
      res.status,
      errPayload?.message || `Request failed with status ${res.status}`,
      errPayload?.code || 'API_ERROR',
      errPayload?.details
    );
  }

  return data as T;
}
