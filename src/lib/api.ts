const metaEnv = (
  import.meta as unknown as {
    env?: { DEV?: boolean; VITE_API_BASE_URL?: string };
  }
).env;

// In Vite dev mode, requests must stay relative (/api/...) so the Vite proxy forwards
// them to VITE_API_BASE_URL same-origin; browsers block JavaScript from reading
// HttpOnly cookies (mst_admin_session) and block cross-origin SameSite=Lax cookies.
export const API_BASE_URL = metaEnv?.DEV
  ? ''
  : (metaEnv?.VITE_API_BASE_URL ?? '').replace(/\/$/, '');

const ADMIN_TOKEN_COOKIE = 'mst_admin_token';
const SESSION_COOKIE_FALLBACK = 'mst_admin_session';

export function getCookie(name: string): string | undefined {
  if (typeof document === 'undefined') return undefined;
  const prefix = `${encodeURIComponent(name)}=`;
  const parts = document.cookie ? document.cookie.split('; ') : [];
  for (const part of parts) {
    if (part.startsWith(prefix)) {
      return decodeURIComponent(part.slice(prefix.length));
    }
  }
  return undefined;
}

export function setCookie(
  name: string,
  value: string,
  maxAgeSeconds = 60 * 60 * 24
): void {
  if (typeof document === 'undefined') return;
  const secureFlag =
    typeof window !== 'undefined' && window.location.protocol === 'https:'
      ? '; Secure'
      : '';
  document.cookie = `${encodeURIComponent(name)}=${encodeURIComponent(
    value
  )}; Path=/; Max-Age=${maxAgeSeconds}; SameSite=Lax${secureFlag}`;
}

export function deleteCookie(name: string): void {
  if (typeof document === 'undefined') return;
  document.cookie = `${encodeURIComponent(
    name
  )}=; Path=/; Max-Age=0; SameSite=Lax`;
}

export function saveAdminToken(token?: string): void {
  if (token && token.trim()) {
    setCookie(ADMIN_TOKEN_COOKIE, token.trim());
  }
}

export function getAdminToken(): string | undefined {
  return (
    getCookie(ADMIN_TOKEN_COOKIE) ||
    getCookie(SESSION_COOKIE_FALLBACK) ||
    undefined
  );
}

export function clearAdminToken(): void {
  deleteCookie(ADMIN_TOKEN_COOKIE);
}

export async function adminFetch(
  path: string,
  init: RequestInit = {}
): Promise<Response> {
  const headers = new Headers(init.headers);
  const token = getAdminToken();
  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  return fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers,
    credentials: 'include',
  });
}
