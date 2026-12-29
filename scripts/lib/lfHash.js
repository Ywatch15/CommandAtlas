import crypto from 'node:crypto';

/**
 * Normalises CRLF/CR line endings to LF so content checksums and byte sizes
 * stay identical across Windows, macOS, and Linux checkouts.
 * @param {string} text
 * @returns {string}
 */
export function normalizeToLf(text) {
  return String(text ?? '')
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n');
}

/**
 * Computes a SHA-256 hex digest over LF-normalised UTF-8 bytes.
 * @param {string} text
 * @returns {string}
 */
export function hashLfContent(text) {
  return crypto.createHash('sha256').update(normalizeToLf(text), 'utf8').digest('hex');
}

/**
 * Returns the UTF-8 byte length after LF normalisation.
 * @param {string} text
 * @returns {number}
 */
export function byteLengthLf(text) {
  return Buffer.byteLength(normalizeToLf(text), 'utf8');
}
