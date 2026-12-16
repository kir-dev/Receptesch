import createClient, { type Middleware } from 'openapi-fetch';
import { apiUrl } from './config';
import type { paths } from './schema';
import type { ProblemDetail } from './types';

/**
 * Structured error thrown when a backend API request fails.
 */
export class ApiError extends Error {
  /** HTTP status code returned by the server. */
  readonly status: number;
  /** Human-readable error message. */
  readonly detail: string;
  /** Validation errors keyed by request field name. */
  readonly fieldErrors: Record<string, string>;

  /**
   * Creates an API error from status, detail message, and optional field errors.
   *
   * @param status - HTTP status code.
   * @param detail - Error description suitable for display.
   * @param fieldErrors - Per-field validation messages, if any.
   */
  constructor(status: number, detail: string, fieldErrors: Record<string, string> = {}) {
    super(detail);
    this.name = 'ApiError';
    this.status = status;
    this.detail = detail;
    this.fieldErrors = fieldErrors;
  }
}

/**
 * Type guard checking whether an unknown error value is an {@link ApiError}.
 *
 * @param error - Caught error value.
 * @returns `true` if `error` is an `ApiError` instance.
 */
export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError;
}

const MUTATING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);
let cachedCsrfToken: string | null = null;

function readCookie(name: string): string | null {
  if (typeof document === 'undefined') return null;
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = document.cookie.match(new RegExp(`(?:^|; )${escaped}=([^;]*)`));
  return match ? decodeURIComponent(match[1]) : null;
}

/**
 * Returns the active CSRF token, fetching a fresh one from `/api/auth/csrf` if needed.
 *
 * @returns The CSRF token string, or `null` if unavailable.
 */
export async function ensureCsrfToken(): Promise<string | null> {
  const fromCookie = readCookie('XSRF-TOKEN');
  if (fromCookie) {
    cachedCsrfToken = fromCookie;
    return fromCookie;
  }
  if (cachedCsrfToken) return cachedCsrfToken;

  const response = await fetch(`${apiUrl}/api/auth/csrf`, {
    method: 'GET',
    credentials: 'include',
  });
  const fromHeader = response.headers.get('X-XSRF-TOKEN');
  const refreshedCookie = readCookie('XSRF-TOKEN');
  cachedCsrfToken = refreshedCookie ?? fromHeader;
  return cachedCsrfToken;
}

const csrfMiddleware: Middleware = {
  async onRequest({ request }) {
    if (MUTATING_METHODS.has(request.method.toUpperCase())) {
      const token = await ensureCsrfToken();
      if (token) {
        request.headers.set('X-XSRF-TOKEN', token);
      }
    }
    return request;
  },
  async onResponse({ response }) {
    const headerToken = response.headers.get('X-XSRF-TOKEN');
    if (headerToken) {
      cachedCsrfToken = headerToken;
    }
    return response;
  },
};

/**
 * Typed HTTP client configured with session cookies and automatic CSRF token handling.
 */
export const apiClient = createClient<paths>({
  baseUrl: apiUrl,
  credentials: 'include',
});

apiClient.use(csrfMiddleware);

/**
 * Converts a failed response payload into an {@link ApiError} with sensible fallback messages.
 *
 * @param error - Parsed error body (typically RFC 7807 `ProblemDetail`).
 * @param response - Underlying Fetch `Response`.
 * @returns Normalized `ApiError` instance.
 */
export function toApiError(error: unknown, response: Response): ApiError {
  const problem = (error && typeof error === 'object' ? error : {}) as ProblemDetail;
  const status = problem.status ?? response.status;
  const detail =
    problem.detail ??
    (status === 401
      ? 'Bejelentkezés szükséges.'
      : status === 403
        ? 'Nincs jogosultságod ehhez a művelethez.'
        : status === 404
          ? 'A keresett elem nem található.'
          : 'Váratlan hiba történt.');
  return new ApiError(status, detail, problem.fieldErrors ?? {});
}

/**
 * Extracts typed response data from an `openapi-fetch` result or throws an {@link ApiError}.
 *
 * @param result - Result object returned by `apiClient`.
 * @returns Parsed response payload typed as `T`.
 * @throws {@link ApiError} When the HTTP status is not OK or an error payload is present.
 */
export function unwrap<T>(result: {
  data?: unknown;
  error?: unknown;
  response: Response;
}): T {
  if (!result.response.ok || result.error !== undefined) {
    throw toApiError(result.error, result.response);
  }
  return result.data as T;
}

/**
 * Asserts that a `204 No Content` / empty `openapi-fetch` call succeeded.
 *
 * @param result - Result object returned by `apiClient`.
 * @throws {@link ApiError} When the HTTP status is not OK or an error payload is present.
 */
export function unwrapVoid(result: { error?: unknown; response: Response }): void {
  if (!result.response.ok || result.error !== undefined) {
    throw toApiError(result.error, result.response);
  }
}

/**
 * Uploads a cover image for a recipe via `multipart/form-data`.
 *
 * @param recipeId - Target recipe ID.
 * @param file - Image file selected by the user.
 * @returns Object containing the served `imageUrl`.
 * @throws {@link ApiError} When the upload is rejected by the server.
 */
export async function uploadRecipeImage(recipeId: number, file: File): Promise<{ imageUrl: string }> {
  const token = await ensureCsrfToken();
  const formData = new FormData();
  formData.append('file', file);

  const response = await fetch(`${apiUrl}/api/recipes/${recipeId}/image`, {
    method: 'POST',
    credentials: 'include',
    headers: token ? { 'X-XSRF-TOKEN': token } : undefined,
    body: formData,
  });

  const headerToken = response.headers.get('X-XSRF-TOKEN');
  if (headerToken) cachedCsrfToken = headerToken;

  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw toApiError(body, response);
  }
  return (await response.json()) as { imageUrl: string };
}
