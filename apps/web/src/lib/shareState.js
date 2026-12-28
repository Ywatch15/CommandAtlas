/**
 * shareState.js — Zero-backend, SSR-safe URL hash state serializer (`#state=...`)
 * using native Base64url + UTF-8 JSON (zero extra dependencies).
 */

function toBase64Url(bytes) {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  const b64 =
    typeof btoa === 'function' ? btoa(binary) : Buffer.from(binary, 'binary').toString('base64');
  return b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function fromBase64Url(str) {
  const padded = str.replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (padded.length % 4)) % 4;
  const normalized = padded + '='.repeat(padLen);
  const binary =
    typeof atob === 'function'
      ? atob(normalized)
      : Buffer.from(normalized, 'base64').toString('binary');
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

/**
 * Encodes a plain JSON-serializable object into a compact Base64url string.
 * @param {unknown} obj
 * @returns {string}
 */
export function encodeShareState(obj) {
  try {
    const json = JSON.stringify(obj);
    const bytes = new TextEncoder().encode(json);
    return toBase64Url(bytes);
  } catch {
    return '';
  }
}

/**
 * Decodes a `#state=...` URL hash (or raw Base64url payload) back into an object.
 * Returns null on missing, malformed, or oversized input.
 * @param {string} [hashOrEncoded]
 * @returns {object | null}
 */
export function decodeShareState(hashOrEncoded = '') {
  try {
    let raw = String(hashOrEncoded || '').trim();
    if (!raw) return null;
    if (raw.startsWith('#')) raw = raw.slice(1);
    if (raw.startsWith('state=')) raw = raw.slice(6);
    if (!raw || raw.length > 64_000) return null;
    const bytes = fromBase64Url(raw);
    const json = new TextDecoder().decode(bytes);
    const parsed = JSON.parse(json);
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
}

/**
 * Builds a full shareable URL with `#state=...` using current window.location when available.
 * @param {string} pathname
 * @param {object} payload
 * @returns {string}
 */
export function buildShareUrl(pathname, payload) {
  const encoded = encodeShareState(payload);
  const origin = typeof window !== 'undefined' && window.location ? window.location.origin : '';
  return `${origin}${pathname}${encoded ? `#state=${encoded}` : ''}`;
}

/**
 * Generates a Markdown badge/link embed pointing at a shareable URL.
 * @param {string} label
 * @param {string} url
 * @returns {string}
 */
export function buildMarkdownEmbed(label, url) {
  const safeLabel = String(label || 'Open in CommandAtlas').replace(/[[\]]/g, '');
  return `[![${safeLabel}](https://img.shields.io/badge/CommandAtlas-${encodeURIComponent(safeLabel.slice(0, 40))}-a3e635?style=flat-square&labelColor=050505)](${url})`;
}

/**
 * Copies text safely across modern Clipboard API and legacy execCommand fallback.
 * @param {string} text
 * @returns {Promise<boolean>}
 */
export async function copyShareText(text) {
  if (typeof window === 'undefined') return false;
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* fallback below */
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0;pointer-events:none';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}
