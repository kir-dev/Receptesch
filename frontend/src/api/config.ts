function trimTrailingSlash(value: string): string {
  return value.endsWith('/') ? value.slice(0, -1) : value;
}

/**
 * Base URL for backend API calls.
 *
 * Empty in local Vite dev (proxied via `vite.config.ts`), or set via `VITE_API_URL`
 * when frontend and backend are deployed on separate origins (e.g. `https://api.receptesch.sch.bme.hu`).
 */
export const apiUrl: string = trimTrailingSlash(import.meta.env.VITE_API_URL?.trim() || '');

const authOrigin: string = apiUrl || (import.meta.env.DEV ? 'http://localhost:8080' : '');

/** Backend AuthSCH OAuth2 authorization entry point. */
export const loginUrl: string = `${authOrigin}/oauth2/authorization/authsch`;

/**
 * Resolves a backend-relative asset path (such as `/api/uploads/...`) against {@link apiUrl}.
 *
 * @param path - Relative or absolute URL returned by the API.
 * @returns Resolved URL suitable for `img[src]`, or `null` if empty.
 */
export function resolveAssetUrl(path: string | null | undefined): string | null {
  if (!path) return null;
  if (path.startsWith('http://') || path.startsWith('https://') || path.startsWith('blob:')) {
    return path;
  }
  return `${apiUrl}${path.startsWith('/') ? path : `/${path}`}`;
}
