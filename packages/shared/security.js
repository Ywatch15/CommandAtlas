/**
 * security.js — Isomorphic (browser + Node) security validation & sanitization helpers.
 * Never imports Node built-ins so client components and Next.js Edge middleware can import safely.
 */

export const MAX_USERNAME_LENGTH = 50;
export const MAX_EMAIL_LENGTH = 254;
export const MIN_PASSWORD_LENGTH = 6;
export const MAX_PASSWORD_BYTES = 72;
export const MAX_COMMAND_SLUG_LENGTH = 100;
export const MAX_NOTE_LENGTH = 20000;
export const MAX_SYNC_BATCH_SIZE = 500;
export const MAX_EXPLAIN_INPUT_LENGTH = 4096;
export const MAX_SEARCH_QUERY_LENGTH = 200;
export const MAX_SEARCH_TOKENS = 12;
export const MAX_MARKDOWN_INPUT_LENGTH = 50000;

export const DANGEROUS_OBJECT_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

const BIDI_CHARS = [
  { code: 0x202a, name: 'LEFT-TO-RIGHT EMBEDDING (LRE)' },
  { code: 0x202b, name: 'RIGHT-TO-LEFT EMBEDDING (RLE)' },
  { code: 0x202c, name: 'POP DIRECTIONAL FORMATTING (PDF)' },
  { code: 0x202d, name: 'LEFT-TO-RIGHT OVERRIDE (LRO)' },
  { code: 0x202e, name: 'RIGHT-TO-LEFT OVERRIDE (RLO)' },
  { code: 0x2066, name: 'LEFT-TO-RIGHT ISOLATE (LRI)' },
  { code: 0x2067, name: 'RIGHT-TO-LEFT ISOLATE (RLI)' },
  { code: 0x2068, name: 'FIRST STRONG ISOLATE (FSI)' },
  { code: 0x2069, name: 'POP DIRECTIONAL ISOLATE (PDI)' },
  { code: 0x061c, name: 'ARABIC LETTER MARK (ALM)' },
  { code: 0x200e, name: 'LEFT-TO-RIGHT MARK (LRM)' },
  { code: 0x200f, name: 'RIGHT-TO-LEFT MARK (RLM)' },
];

const ZERO_WIDTH_CHARS = [
  { code: 0x200b, name: 'ZERO WIDTH SPACE (ZWSP)' },
  { code: 0x200c, name: 'ZERO WIDTH NON-JOINER (ZWNJ)' },
  { code: 0x200d, name: 'ZERO WIDTH JOINER (ZWJ)' },
  { code: 0xfeff, name: 'ZERO WIDTH NO-BREAK SPACE / BOM' },
  { code: 0x2060, name: 'WORD JOINER (WJ)' },
  { code: 0x00ad, name: 'SOFT HYPHEN (SHY)' },
];

const BIDI_MAP = new Map(BIDI_CHARS.map((c) => [c.code, c.name]));
const ZERO_WIDTH_MAP = new Map(ZERO_WIDTH_CHARS.map((c) => [c.code, c.name]));
const COMMAND_SLUG_RE = /^[a-z0-9][a-z0-9._-]{0,99}$/i;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
// eslint-disable-next-line no-control-regex
const CONTROL_CHARS_RE = /[\u0000-\u001f\u007f]/;
const IPV4_RE = /^(25[0-5]|2[0-4]\d|1?\d?\d)(\.(25[0-5]|2[0-4]\d|1?\d?\d)){3}$/;
const IPV6_RE = /^[0-9a-f:]+$/i;

/**
 * Detects Trojan Source Bidi overrides and invisible zero-width spoofing characters.
 * @param {string} text
 * @returns {{ hasSpoofing: boolean, hasBidi: boolean, hasZeroWidth: boolean, findings: Array<{ codePoint: string, name: string, category: 'bidi' | 'zero-width', index: number }> }}
 */
export function detectUnicodeSpoofing(text) {
  if (!text || typeof text !== 'string') {
    return { hasSpoofing: false, hasBidi: false, hasZeroWidth: false, findings: [] };
  }

  const findings = [];
  let hasBidi = false;
  let hasZeroWidth = false;

  for (let i = 0; i < text.length; i += 1) {
    const code = text.charCodeAt(i);
    if (BIDI_MAP.has(code)) {
      hasBidi = true;
      findings.push({
        codePoint: `U+${code.toString(16).toUpperCase().padStart(4, '0')}`,
        name: BIDI_MAP.get(code),
        category: 'bidi',
        index: i,
      });
    } else if (ZERO_WIDTH_MAP.has(code)) {
      hasZeroWidth = true;
      findings.push({
        codePoint: `U+${code.toString(16).toUpperCase().padStart(4, '0')}`,
        name: ZERO_WIDTH_MAP.get(code),
        category: 'zero-width',
        index: i,
      });
    }
  }

  return {
    hasSpoofing: hasBidi || hasZeroWidth,
    hasBidi,
    hasZeroWidth,
    findings,
  };
}

/**
 * Checks whether a parsed JSON value contains prototype pollution keys anywhere in its tree.
 * Uses getOwnPropertyNames so even own "__proto__" properties from JSON.parse are caught.
 * @param {unknown} value
 * @param {number} [depth]
 * @returns {boolean}
 */
export function hasDangerousKeys(value, depth = 0) {
  if (depth > 10 || value === null || typeof value !== 'object') return false;

  if (Array.isArray(value)) {
    return value.some((item) => hasDangerousKeys(item, depth + 1));
  }

  const names = Object.getOwnPropertyNames(value);
  for (const key of names) {
    if (DANGEROUS_OBJECT_KEYS.has(key)) return true;
    if (hasDangerousKeys(value[key], depth + 1)) return true;
  }
  return false;
}

/**
 * Deep-clones plain objects/arrays while dropping __proto__, constructor, and prototype keys.
 * @param {unknown} value
 * @param {number} [depth]
 * @returns {unknown}
 */
export function stripDangerousKeys(value, depth = 0) {
  if (depth > 10 || value === null || typeof value !== 'object') return value;

  if (Array.isArray(value)) {
    return value.map((item) => stripDangerousKeys(item, depth + 1));
  }

  const clean = {};
  for (const key of Object.keys(value)) {
    if (DANGEROUS_OBJECT_KEYS.has(key)) continue;
    clean[key] = stripDangerousKeys(value[key], depth + 1);
  }
  return clean;
}

/**
 * Validates optional display name with strict 50-char boundary to avoid truncation bugs.
 * @param {unknown} rawName
 * @returns {{ ok: boolean, value: string, error?: string }}
 */
export function validateUsername(rawName) {
  if (rawName === undefined || rawName === null) {
    return { ok: true, value: '' };
  }
  if (typeof rawName !== 'string') {
    return { ok: false, value: '', error: 'Name must be a string.' };
  }
  const trimmed = rawName.trim();
  if (trimmed.length > MAX_USERNAME_LENGTH) {
    return {
      ok: false,
      value: '',
      error: `Name must be at most ${MAX_USERNAME_LENGTH} characters.`,
    };
  }
  if (CONTROL_CHARS_RE.test(trimmed) || detectUnicodeSpoofing(trimmed).hasSpoofing) {
    return {
      ok: false,
      value: '',
      error: 'Name contains disallowed control or directional formatting characters.',
    };
  }
  return { ok: true, value: trimmed };
}

/**
 * Validates email length and basic format without ReDoS-prone backtracking.
 * @param {unknown} rawEmail
 * @returns {{ ok: boolean, value: string, error?: string }}
 */
export function validateEmail(rawEmail) {
  if (typeof rawEmail !== 'string') {
    return { ok: false, value: '', error: 'Valid email is required.' };
  }
  const normalized = rawEmail.trim().toLowerCase();
  if (!normalized || normalized.length > MAX_EMAIL_LENGTH || !EMAIL_RE.test(normalized)) {
    return { ok: false, value: '', error: 'Valid email (max 254 chars) is required.' };
  }
  if (CONTROL_CHARS_RE.test(normalized) || detectUnicodeSpoofing(normalized).hasSpoofing) {
    return { ok: false, value: '', error: 'Email contains disallowed characters.' };
  }
  return { ok: true, value: normalized };
}

/**
 * Validates password bounds cleanly against bcrypt's 72-byte ceiling.
 * @param {unknown} rawPassword
 * @returns {{ ok: boolean, error?: string }}
 */
export function validatePassword(rawPassword) {
  if (typeof rawPassword !== 'string' || rawPassword.length < MIN_PASSWORD_LENGTH) {
    return { ok: false, error: 'Email and password (min 6 chars) are required.' };
  }
  const byteLength = new TextEncoder().encode(rawPassword).length;
  if (byteLength > MAX_PASSWORD_BYTES) {
    return {
      ok: false,
      error: `Password must not exceed ${MAX_PASSWORD_BYTES} bytes.`,
    };
  }
  return { ok: true };
}

/**
 * Validates command slug identifier syntax and length.
 * @param {unknown} slug
 * @returns {boolean}
 */
export function isValidCommandSlug(slug) {
  return (
    typeof slug === 'string' &&
    slug.length > 0 &&
    slug.length <= MAX_COMMAND_SLUG_LENGTH &&
    COMMAND_SLUG_RE.test(slug)
  );
}

/**
 * Escapes HTML-significant characters in JSON-LD strings to stop </script> breakout XSS.
 * @param {unknown} data
 * @returns {string}
 */
export function safeJsonLd(data) {
  return JSON.stringify(data)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

/**
 * Defense-in-depth HTML sanitizer for Node/SSG environments where DOMPurify window is absent.
 * Strips dangerous elements, inline event attributes, inline styles, and unsafe URI schemes.
 * @param {string} html
 * @returns {string}
 */
export function sanitizeHtmlFallback(html) {
  if (!html || typeof html !== 'string') return '';

  return (
    html
      // Remove dangerous paired tags and their content
      .replace(/<(script|style|iframe|object|embed|svg|math|form)\b[^>]*>[\s\S]*?<\/\1>/gi, '')
      // Remove self-closing or unclosed dangerous tags
      .replace(/<\/?(script|style|iframe|object|embed|svg|math|form|meta|base|link)\b[^>]*>/gi, '')
      // Strip inline event handlers (quoted and unquoted)
      .replace(/\s+on[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
      // Strip inline style and srcdoc attributes
      .replace(/\s+(?:style|srcdoc)\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
      // Block javascript:, vbscript:, and data: URIs inside href/src/action attributes (including whitespace/entity obfuscation)
      .replace(
        /(\s(?:href|src|action|formaction)\s*=\s*["']?)([\s\S]*?)(["'\s>])/gi,
        (full, prefix, val, suffix) => {
          const decoded = val
            .replace(/&#x([0-9a-f]+);?/gi, (_, hex) => String.fromCharCode(parseInt(hex, 16)))
            .replace(/&#(\d+);?/g, (_, dec) => String.fromCharCode(parseInt(dec, 10)))
            // eslint-disable-next-line no-control-regex
            .replace(/[\u0000-\u0020]+/g, '')
            .toLowerCase();
          if (
            decoded.startsWith('javascript:') ||
            decoded.startsWith('vbscript:') ||
            decoded.startsWith('data:')
          ) {
            return `${prefix}#blocked${suffix}`;
          }
          return full;
        }
      )
  );
}

/**
 * Validates IPv4 or IPv6 literal syntax.
 * @param {string} ip
 * @returns {boolean}
 */
export function isValidIpAddress(ip) {
  if (!ip || typeof ip !== 'string' || ip.length > 45) return false;
  return IPV4_RE.test(ip) || (ip.includes(':') && IPV6_RE.test(ip));
}

/**
 * Extracts client IP safely without trusting spoofable X-Forwarded-For unless trustProxy is enabled.
 * When trustProxy is enabled, selects the rightmost forwarded IP before our edge hop.
 * @param {Record<string, string | string[] | undefined>} headers
 * @param {string} [remoteAddress]
 * @param {{ trustProxy?: boolean }} [options]
 * @returns {string}
 */
export function getTrustedClientIp(headers = {}, remoteAddress = '', options = {}) {
  const trustProxy = Boolean(options.trustProxy);
  if (trustProxy) {
    const rawXff = headers['x-forwarded-for'] ?? headers['X-Forwarded-For'];
    const xffValue = Array.isArray(rawXff) ? rawXff.join(',') : rawXff;
    if (typeof xffValue === 'string' && xffValue.trim()) {
      const candidates = xffValue
        .split(',')
        .map((part) => part.trim())
        .filter((part) => isValidIpAddress(part));
      if (candidates.length > 0) {
        return candidates[candidates.length - 1];
      }
    }

    const rawRealIp = headers['x-real-ip'] ?? headers['X-Real-IP'];
    if (typeof rawRealIp === 'string' && isValidIpAddress(rawRealIp.trim())) {
      return rawRealIp.trim();
    }
  }

  return typeof remoteAddress === 'string' && isValidIpAddress(remoteAddress)
    ? remoteAddress
    : '127.0.0.1';
}

/**
 * Normalizes a host header value (strips optional port) and validates against hostname injection.
 * @param {string | null | undefined} value
 * @returns {string | null}
 */
export function normalizeHostHeader(value) {
  if (!value || typeof value !== 'string') return null;
  const trimmed = value.trim().toLowerCase();
  if (!trimmed || trimmed.includes(',') || trimmed.includes('/') || /\s/.test(trimmed)) {
    return null;
  }
  const hostname = trimmed.replace(/:\d+$/, '');
  return /^[a-z0-9.-]+$/.test(hostname) ? hostname : null;
}

/**
 * Evaluates incoming request Host and proxy override headers for cache poisoning / IP spoofing defense.
 * Used identically by Next.js Edge middleware and tests.
 * @param {(name: string) => string | null | undefined} getHeader
 * @param {{ trustProxy?: boolean }} [options]
 * @returns {{ ok: boolean, status: number, error?: string }}
 */
export function evaluateProxyHeaders(getHeader, options = {}) {
  const trustProxy = Boolean(options.trustProxy);

  if (getHeader('x-original-url') || getHeader('x-rewrite-url')) {
    return { ok: false, status: 400, error: 'Invalid proxy override header' };
  }

  const hostHeader = normalizeHostHeader(getHeader('host'));
  if (!hostHeader) {
    return { ok: false, status: 400, error: 'Invalid Host header' };
  }

  const rawForwardedHost = getHeader('x-forwarded-host');
  if (!trustProxy && rawForwardedHost) {
    const forwardedHost = normalizeHostHeader(rawForwardedHost);
    if (!forwardedHost || forwardedHost !== hostHeader) {
      return { ok: false, status: 400, error: 'Untrusted forwarded host header' };
    }
  }

  return { ok: true, status: 200 };
}
