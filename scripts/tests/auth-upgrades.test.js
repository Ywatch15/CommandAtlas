import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  DEFAULT_AUTH_MODE,
  OFFLINE_GRACE_MS,
  isPublicSeoPath,
  isRouteProtected,
  resolveAuthMode,
  validateStrongPassword,
} from '../../packages/shared/auth.js';
import {
  createOpaqueToken,
  generatePkcePair,
  hashTokenSha256,
  signOfflineGraceSnapshot,
  verifyOfflineGraceSnapshot,
} from '../../packages/shared/node-security.js';
import { createRateLimiter } from '../../apps/server/middleware/rateLimit.js';
import { resolveEmailProvider } from '../../apps/server/lib/mail.js';
import { evaluateOfflineGrace } from '../../apps/web/lib/authGrace.js';

const ROOT = process.cwd();

test('resolveAuthMode defaults to academy and fails loudly on invalid input', () => {
  assert.equal(resolveAuthMode(undefined), DEFAULT_AUTH_MODE);
  assert.equal(resolveAuthMode(''), 'academy');
  assert.equal(resolveAuthMode('optional'), 'optional');
  assert.equal(resolveAuthMode('ACADEMY'), 'academy');
  assert.equal(resolveAuthMode('required'), 'required');
  assert.throws(() => resolveAuthMode('invalid-mode'), /Invalid AUTH_MODE/);
});

test('route access matrix enforces optional, academy, and required modes', () => {
  // optional: nothing gated
  assert.equal(isRouteProtected('/review', 'optional'), false);
  assert.equal(isRouteProtected('/account', 'optional'), false);

  // academy: reference stays public; /account requires auth
  assert.equal(isRouteProtected('/command/git', 'academy'), false);
  assert.equal(isRouteProtected('/review', 'academy'), false);
  assert.equal(isRouteProtected('/account', 'academy'), true);

  // required: public SEO & auth/offline remain open; app routes require auth
  const publicPaths = [
    '/',
    '/login',
    '/signup',
    '/forgot-password',
    '/reset-password',
    '/verify-email',
    '/offline.html',
    '/command/ls',
    '/task/how-list-files',
    '/error/err-ssh-permission-denied-publickey',
    '/workflow/debug-dns',
    '/category/git',
    '/how/copy-files',
    '/visualize/git-dag',
  ];
  for (const p of publicPaths) {
    assert.equal(isPublicSeoPath(p), true, `Expected public: ${p}`);
    assert.equal(isRouteProtected(p, 'required'), false, `Expected unprotected in required: ${p}`);
  }

  for (const p of ['/account', '/profile', '/settings', '/bookmarks', '/notes', '/review']) {
    assert.equal(isRouteProtected(p, 'required'), true, `Expected protected in required: ${p}`);
  }
});

test('validateStrongPassword enforces 10+ chars, common-password list, and 72-byte ceiling', () => {
  assert.equal(validateStrongPassword('short12').ok, false);
  assert.equal(validateStrongPassword('password123').ok, false);
  assert.equal(validateStrongPassword('1234567890').ok, false);
  assert.equal(validateStrongPassword('a'.repeat(73)).ok, false);
  assert.equal(validateStrongPassword('correct-horse-battery-staple').ok, true);
});

test('opaque token hashing and PKCE pair generation are deterministic and valid', () => {
  const { token, tokenHash } = createOpaqueToken(32);
  assert.ok(token.length >= 40);
  assert.equal(hashTokenSha256(token), tokenHash);
  assert.notEqual(hashTokenSha256(`${token}x`), tokenHash);

  const pkce = generatePkcePair();
  assert.ok(pkce.codeVerifier.length >= 40);
  assert.ok(pkce.codeChallenge.length >= 40);
  assert.notEqual(pkce.codeChallenge, pkce.codeVerifier);
  assert.ok(pkce.state.length >= 30);
});

test('offline grace snapshot verifies signature and enforces 14-day expiry', () => {
  const now = 1_700_000_000_000;
  const snap = signOfflineGraceSnapshot({
    userId: 'user-123',
    email: 'dev@example.com',
    name: 'Dev',
    expiresAt: now + OFFLINE_GRACE_MS,
  });

  assert.equal(verifyOfflineGraceSnapshot(snap, now), true);
  assert.equal(verifyOfflineGraceSnapshot({ ...snap, userId: 'user-999' }, now), false);
  assert.equal(verifyOfflineGraceSnapshot(snap, now + OFFLINE_GRACE_MS + 1), false);

  assert.equal(evaluateOfflineGrace(snap, now), 'valid');
  assert.equal(evaluateOfflineGrace(snap, now + OFFLINE_GRACE_MS + 1), 'expired');
  assert.equal(evaluateOfflineGrace(null, now), 'missing');
});

test('rate limiter enforces per-IP and per-account sliding windows', () => {
  let clock = 1000;
  const limiter = createRateLimiter({
    windowMs: 10_000,
    maxIp: 5,
    maxAccount: 2,
    nowFn: () => clock,
  });

  assert.equal(limiter.evaluate({ ip: '10.0.0.1', account: 'a@example.com' }).allowed, true);
  assert.equal(limiter.evaluate({ ip: '10.0.0.1', account: 'a@example.com' }).allowed, true);
  // 3rd attempt for same account is blocked
  assert.equal(limiter.evaluate({ ip: '10.0.0.2', account: 'a@example.com' }).allowed, false);
  // After window expires, allowed again
  clock += 10_001;
  assert.equal(limiter.evaluate({ ip: '10.0.0.1', account: 'a@example.com' }).allowed, true);
});

test('resolveEmailProvider accepts valid providers and rejects unknown ones', () => {
  assert.equal(resolveEmailProvider('console'), 'console');
  assert.equal(resolveEmailProvider('resend'), 'resend');
  assert.equal(resolveEmailProvider('smtp'), 'smtp');
  assert.throws(() => resolveEmailProvider('sendgrid'), /Invalid EMAIL_PROVIDER/);
});

test('server auth routes scope user queries by req.userId and restrict CORS', () => {
  const authSrc = fs.readFileSync(path.join(ROOT, 'apps/server/routes/auth.js'), 'utf8');
  assert.match(authSrc, /where:\s*\{\s*id:\s*targetId,\s*userId:\s*req\.userId/);
  assert.match(authSrc, /where:\s*\{\s*userId:\s*req\.userId,\s*revokedAt:\s*null/);
  assert.match(authSrc, /prisma\.user\.delete\(\{\s*where:\s*\{\s*id:\s*req\.userId/);

  const serverIndex = fs.readFileSync(path.join(ROOT, 'apps/server/index.js'), 'utf8');
  assert.match(serverIndex, /resolveAuthMode\(process\.env\.AUTH_MODE\)/);
  assert.match(serverIndex, /allowedOrigins\.has\(origin\)/);
  assert.match(serverIndex, /credentials:\s*true/);
});
