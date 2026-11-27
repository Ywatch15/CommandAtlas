/**
 * node-security.js — Server-only security primitives using Node's crypto module.
 * Never import this module from client components or Next.js Edge middleware.
 */

import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';

// Precomputed bcrypt cost-10 hash used on missing-user login to equalize timing
export const DUMMY_BCRYPT_HASH = '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy';

const JWT_ALGORITHM = 'HS256';
const DEV_FALLBACK_SECRET = 'dev_secret_key_cmd_atlas';

/**
 * Resolves JWT signing secret, failing closed in production if JWT_SECRET is missing.
 * @returns {string}
 */
export function getJwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (secret && secret.trim().length > 0) {
    return secret;
  }
  if (process.env.NODE_ENV === 'production') {
    throw new Error('FATAL: JWT_SECRET environment variable is required in production.');
  }
  return DEV_FALLBACK_SECRET;
}

/**
 * Constant-time equality check over arbitrary-length strings via SHA-256 digests.
 * @param {unknown} a
 * @param {unknown} b
 * @returns {boolean}
 */
export function safeEqualStrings(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  const digestA = crypto.createHash('sha256').update(a).digest();
  const digestB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(digestA, digestB);
}

/**
 * Signs an HS256 JWT with explicit algorithm pinning.
 * @param {object} payload
 * @param {object} [options]
 * @returns {string}
 */
export function signAuthToken(payload, options = {}) {
  return jwt.sign(payload, getJwtSecret(), {
    expiresIn: '7d',
    ...options,
    algorithm: JWT_ALGORITHM,
  });
}

/**
 * Verifies a Bearer JWT strictly enforcing HS256 to defeat algorithm confusion attacks.
 * @param {unknown} token
 * @returns {object | null}
 */
export function verifyAuthToken(token) {
  if (typeof token !== 'string' || token.length === 0 || token.length > 2048) {
    return null;
  }
  if (token.split('.').length !== 3) {
    return null;
  }

  try {
    return jwt.verify(token, getJwtSecret(), { algorithms: [JWT_ALGORITHM] });
  } catch {
    return null;
  }
}

/**
 * Generates a cryptographically strong random token hex string (replaces any Math.random pattern).
 * @param {number} [bytes]
 * @returns {string}
 */
export function generateSecureToken(bytes = 32) {
  return crypto.randomBytes(bytes).toString('hex');
}
