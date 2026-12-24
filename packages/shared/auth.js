/**
 * auth.js — Isomorphic (browser + Edge + Node) AUTH_MODE config, route gating,
 * and strong password validation helpers.
 * Never imports Node built-ins so client components and Next.js Edge middleware can import safely.
 */

export const AUTH_MODES = Object.freeze(['optional', 'academy', 'required']);
export const DEFAULT_AUTH_MODE = 'academy';
export const OFFLINE_GRACE_DAYS = 14;
export const OFFLINE_GRACE_MS = OFFLINE_GRACE_DAYS * 24 * 60 * 60 * 1000;
export const MIN_STRONG_PASSWORD_LENGTH = 10;
export const MAX_PASSWORD_BYTES = 72;
export const AUTH_COOKIE_NAME = 'ca_session';
export const REFRESH_COOKIE_NAME = 'ca_refresh';
export const OAUTH_PROVIDERS = Object.freeze(['github', 'google']);

// Small bundled list of widely breached / trivial passwords (lowercase normalized)
export const COMMON_PASSWORDS = new Set([
  '1234567890',
  '12345678901',
  '123456789012',
  '0123456789',
  '0987654321',
  'password123',
  'password1234',
  'password12345',
  'password123!',
  'p@ssword123',
  'p@ssw0rd123',
  'qwerty1234',
  'qwerty12345',
  'qwertyuiop',
  'qwertyuiop1',
  'letmein123',
  'letmein1234',
  'welcome123',
  'welcome1234',
  'admin12345',
  'administrator',
  'iloveyou123',
  'football123',
  'monkey1234',
  'dragon1234',
  'master1234',
  'shadow1234',
  'sunshine12',
  'princess12',
  'baseball12',
  'trustno123',
  'superman12',
  'batman1234',
  'abc1234567',
  'abcdefghij',
  '1111111111',
  '0000000000',
  'passw0rd12',
  'changeme12',
  'changeme123',
  'commandatlas',
]);

/**
 * Resolves and validates AUTH_MODE from environment input.
 * Fails loudly (throws) on any invalid non-empty value.
 * @param {string | undefined | null} raw
 * @returns {'optional' | 'academy' | 'required'}
 */
export function resolveAuthMode(raw) {
  if (raw === undefined || raw === null || String(raw).trim() === '') {
    return DEFAULT_AUTH_MODE;
  }
  const normalized = String(raw).trim().toLowerCase();
  if (AUTH_MODES.includes(normalized)) {
    return normalized;
  }
  throw new Error(`Invalid AUTH_MODE "${raw}". Expected one of: ${AUTH_MODES.join(', ')}.`);
}

/**
 * Public SEO & auth/offline routes that remain accessible even in `required` mode.
 */
const PUBLIC_EXACT_PATHS = new Set([
  '/',
  '/login',
  '/signup',
  '/forgot-password',
  '/reset-password',
  '/verify-email',
  '/offline',
  '/offline.html',
  '/robots.txt',
  '/sitemap.xml',
  '/manifest.json',
  '/manifest.webmanifest',
  '/sw.js',
]);

const PUBLIC_SEO_PREFIXES = [
  '/command/',
  '/task/',
  '/error/',
  '/workflow/',
  '/category/',
  '/categories',
  '/how/',
  '/visualize/',
  '/visualizers',
  '/visuals',
  '/api/',
  '/_next/',
  '/packs/',
  '/icons/',
];

/**
 * Returns true if the pathname is a public SEO detail page, auth page, or static/offline asset.
 * @param {string} pathname
 * @returns {boolean}
 */
export function isPublicSeoPath(pathname) {
  if (!pathname || typeof pathname !== 'string') return false;
  const clean = pathname.split('?')[0].split('#')[0] || '/';
  if (PUBLIC_EXACT_PATHS.has(clean)) return true;
  if (
    clean.endsWith('.js') ||
    clean.endsWith('.css') ||
    clean.endsWith('.png') ||
    clean.endsWith('.svg') ||
    clean.endsWith('.ico') ||
    clean.endsWith('.json') ||
    clean.endsWith('.woff2')
  ) {
    return true;
  }
  return PUBLIC_SEO_PREFIXES.some((prefix) => clean === prefix || clean.startsWith(prefix));
}

/**
 * Determines whether a route requires an authenticated session under the given AUTH_MODE.
 * - optional: never gated
 * - academy (default): reference stays public; only /account requires login (cloud sync/certs gated inside UI/API)
 * - required: all non-public app routes require a session
 * @param {string} pathname
 * @param {'optional' | 'academy' | 'required'} mode
 * @returns {boolean}
 */
export function isRouteProtected(pathname, mode = DEFAULT_AUTH_MODE) {
  const validMode = resolveAuthMode(mode);
  if (validMode === 'optional') return false;

  const clean = (pathname || '/').split('?')[0].split('#')[0] || '/';

  if (validMode === 'academy') {
    return clean === '/account' || clean.startsWith('/account/');
  }

  // required mode
  return !isPublicSeoPath(clean);
}

/**
 * Validates password length (10+), bcrypt 72-byte limit, and common-password blocklist.
 * @param {unknown} rawPassword
 * @returns {{ ok: boolean, error?: string }}
 */
export function validateStrongPassword(rawPassword) {
  if (typeof rawPassword !== 'string' || rawPassword.length < MIN_STRONG_PASSWORD_LENGTH) {
    return {
      ok: false,
      error: `Password must be at least ${MIN_STRONG_PASSWORD_LENGTH} characters long.`,
    };
  }
  const byteLength = new TextEncoder().encode(rawPassword).length;
  if (byteLength > MAX_PASSWORD_BYTES) {
    return {
      ok: false,
      error: `Password must not exceed ${MAX_PASSWORD_BYTES} bytes.`,
    };
  }
  const normalized = rawPassword.trim().toLowerCase();
  if (COMMON_PASSWORDS.has(normalized)) {
    return {
      ok: false,
      error: 'That password is too common. Please choose a more unique passphrase.',
    };
  }
  return { ok: true };
}
