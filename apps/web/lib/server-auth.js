import {
  getJwtSecret,
  signAuthToken,
  verifyAuthToken,
} from '@commandatlas/shared/node-security.js';

export { getJwtSecret, signAuthToken, verifyAuthToken };

/**
 * Extracts and verifies the authenticated user from a Bearer token in the request headers.
 * Enforces HS256 algorithm pinning via verifyAuthToken.
 * @param {Request} request
 * @returns {object | null} Decoded JWT payload or null if invalid/missing
 */
export function getAuthenticatedUser(request) {
  const authHeader = request.headers.get('authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }

  const token = authHeader.slice(7).trim();
  return verifyAuthToken(token);
}
