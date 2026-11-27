import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';

import {
  evaluateProxyHeaders,
  getTrustedClientIp,
  normalizeHostHeader,
  validateEmail,
  validatePassword,
  validateUsername,
} from '../../packages/shared/security.js';
import {
  DUMMY_BCRYPT_HASH,
  getJwtSecret,
  safeEqualStrings,
  signAuthToken,
  verifyAuthToken,
} from '../../packages/shared/node-security.js';
import { getAuthenticatedUser } from '../../apps/web/lib/server-auth.js';
import { POST as signupHandler } from '../../apps/web/app/api/auth/signup/route.js';
import { betaGate } from '../../apps/server/middleware/betaGate.js';
import { csrfProtection } from '../../apps/server/middleware/csrf.js';
import nextConfig from '../../apps/web/next.config.js';

describe('Security Regression — Auth, JWT, Boundaries, Timing, Headers & Proxy', () => {
  test('JWT alg confusion: rejects alg=none, HS384, malformed, and oversized tokens', () => {
    const valid = signAuthToken({ id: 42, email: 'alice@example.com' });
    const decodedValid = verifyAuthToken(valid);
    assert.equal(decodedValid?.id, 42);

    // Unsigned alg:none token
    const headerNone = Buffer.from(JSON.stringify({ alg: 'none', typ: 'JWT' })).toString(
      'base64url'
    );
    const payload = Buffer.from(JSON.stringify({ id: 1, email: 'admin@example.com' })).toString(
      'base64url'
    );
    assert.equal(verifyAuthToken(`${headerNone}.${payload}.`), null);

    // HS384 token signed with the same secret must be rejected when HS256 is pinned
    const hs384Token = jwt.sign({ id: 1 }, getJwtSecret(), { algorithm: 'HS384' });
    assert.equal(verifyAuthToken(hs384Token), null);

    // RS256 forged header confusion attempt
    const rs256Header = Buffer.from(JSON.stringify({ alg: 'RS256', typ: 'JWT' })).toString(
      'base64url'
    );
    assert.equal(verifyAuthToken(`${rs256Header}.${payload}.forgedsig`), null);

    // Oversized token > 2048 chars rejected
    assert.equal(verifyAuthToken(`${valid}${'a'.repeat(2100)}`), null);

    // Next.js server-auth helper honors rejection
    const req = new Request('http://localhost/api/auth/me', {
      headers: { Authorization: `Bearer ${hs384Token}` },
    });
    assert.equal(getAuthenticatedUser(req), null);
  });

  test('Production fails closed when JWT_SECRET is missing', () => {
    const prevEnv = process.env.NODE_ENV;
    const prevSecret = process.env.JWT_SECRET;
    try {
      process.env.NODE_ENV = 'production';
      delete process.env.JWT_SECRET;
      assert.throws(() => getJwtSecret(), /JWT_SECRET/i);
    } finally {
      process.env.NODE_ENV = prevEnv;
      if (prevSecret !== undefined) process.env.JWT_SECRET = prevSecret;
    }
  });

  test('Username (50/52-char) & bcrypt 72-byte password truncation boundaries enforced', async () => {
    assert.equal(validateUsername('a'.repeat(50)).ok, true);
    assert.equal(validateUsername('a'.repeat(51)).ok, false);
    assert.equal(validateUsername('a'.repeat(52)).ok, false);
    assert.equal(validateUsername('bad\nname').ok, false);

    assert.equal(validatePassword('a'.repeat(72)).ok, true);
    assert.equal(validatePassword('a'.repeat(73)).ok, false);
    assert.equal(validateEmail('x'.repeat(250) + '@a.com').ok, false);

    // Route handler rejects 52-char username with 400 before touching Prisma
    const req52 = new Request('http://localhost/api/auth/signup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'u'.repeat(52),
        email: 'boundary@example.com',
        password: 'ValidPassword123',
      }),
    });
    const res52 = await signupHandler(req52);
    assert.equal(res52.status, 400);

    // Route handler rejects 73-byte password with 400 before hashing/truncation
    const req73 = new Request('http://localhost/api/auth/signup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'ValidUser',
        email: 'boundary@example.com',
        password: 'p'.repeat(73),
      }),
    });
    const res73 = await signupHandler(req73);
    assert.equal(res73.status, 400);
  });

  test('Timing attack hardening: constant-time string compare & valid dummy bcrypt hash', async () => {
    assert.equal(safeEqualStrings('secret-key-123', 'secret-key-123'), true);
    assert.equal(safeEqualStrings('secret-key-123', 'secret-key-124'), false);
    assert.equal(safeEqualStrings('short', 'much-longer-secret'), false);
    assert.equal(safeEqualStrings(null, 'secret'), false);

    // Dummy hash must be a real bcrypt cost-10 hash so compare performs full work factor
    const dummyMatches = await bcrypt.compare('wrong-password-test', DUMMY_BCRYPT_HASH);
    assert.equal(dummyMatches, false);

    // betaGate enforces constant-time compare when closed beta enabled
    const prevBeta = process.env.CLOSED_BETA_ENABLED;
    const prevKey = process.env.BETA_INVITE_KEY;
    try {
      process.env.CLOSED_BETA_ENABLED = 'true';
      process.env.BETA_INVITE_KEY = 'super-secret-beta-token';

      let statusCode = 200;
      let nextCalled = false;
      const resStub = {
        status(code) {
          statusCode = code;
          return this;
        },
        json() {
          return this;
        },
      };

      betaGate({ headers: { 'x-beta-invite-key': 'wrong' } }, resStub, () => {
        nextCalled = true;
      });
      assert.equal(statusCode, 403);
      assert.equal(nextCalled, false);

      statusCode = 200;
      betaGate({ headers: { 'x-beta-invite-key': 'super-secret-beta-token' } }, resStub, () => {
        nextCalled = true;
      });
      assert.equal(nextCalled, true);
    } finally {
      if (prevBeta === undefined) delete process.env.CLOSED_BETA_ENABLED;
      else process.env.CLOSED_BETA_ENABLED = prevBeta;
      if (prevKey === undefined) delete process.env.BETA_INVITE_KEY;
      else process.env.BETA_INVITE_KEY = prevKey;
    }
  });

  test('CSRF middleware rejects empty, short, and control-char tokens', () => {
    let statusCode = 200;
    let passed = false;
    const resStub = {
      status(code) {
        statusCode = code;
        return this;
      },
      json() {
        return this;
      },
    };

    csrfProtection({ method: 'POST', headers: {} }, resStub, () => {
      passed = true;
    });
    assert.equal(statusCode, 403);
    assert.equal(passed, false);

    statusCode = 200;
    csrfProtection({ method: 'POST', headers: { 'x-csrf-token': 'x' } }, resStub, () => {
      passed = true;
    });
    assert.equal(statusCode, 403);

    statusCode = 200;
    csrfProtection(
      { method: 'POST', headers: { 'x-csrf-token': 'token_atlas_csrf_val' } },
      resStub,
      () => {
        passed = true;
      }
    );
    assert.equal(passed, true);
  });

  test('Spoofed IP headers & Host header cache-poisoning defenses', () => {
    // Ignores spoofed X-Forwarded-For unless trustProxy: true
    assert.equal(
      getTrustedClientIp({ 'x-forwarded-for': '8.8.8.8, 1.2.3.4' }, '10.0.0.5', {
        trustProxy: false,
      }),
      '10.0.0.5'
    );
    // Uses rightmost validated hop when behind trusted proxy
    assert.equal(
      getTrustedClientIp({ 'x-forwarded-for': '127.0.0.1, 203.0.113.9' }, '10.0.0.5', {
        trustProxy: true,
      }),
      '203.0.113.9'
    );
    // Rejects invalid/injected hosts
    assert.equal(normalizeHostHeader('commandatlas.dev, evil.com'), null);
    assert.equal(normalizeHostHeader('evil.com/steal'), null);
    assert.equal(normalizeHostHeader('localhost:4400'), 'localhost');

    // Middleware header validator blocks mismatched X-Forwarded-Host and X-Original-URL
    const poisonedHostRes = evaluateProxyHeaders(
      (k) => ({ host: 'localhost:4400', 'x-forwarded-host': 'attacker.evil.com' })[k],
      { trustProxy: false }
    );
    assert.equal(poisonedHostRes.ok, false);
    assert.equal(poisonedHostRes.status, 400);

    const overrideRes = evaluateProxyHeaders(
      (k) => ({ host: 'localhost:4400', 'x-original-url': '/admin' })[k],
      { trustProxy: false }
    );
    assert.equal(overrideRes.ok, false);
    assert.equal(overrideRes.status, 400);

    const validRes = evaluateProxyHeaders(
      (k) => ({ host: 'localhost:4400', 'x-forwarded-for': '198.51.100.77' })[k],
      { trustProxy: false }
    );
    assert.equal(validRes.ok, true);
    assert.equal(validRes.status, 200);
  });

  test('next.config.js enforces security headers and disables X-Powered-By', async () => {
    assert.equal(nextConfig.poweredByHeader, false);
    const rules = await nextConfig.headers();
    const globalRule = rules.find((r) => r.source === '/(.*)');
    assert.ok(globalRule, 'Global header rule exists');

    const map = new Map(globalRule.headers.map((h) => [h.key.toLowerCase(), h.value]));
    assert.equal(map.get('x-frame-options'), 'DENY');
    assert.equal(map.get('x-content-type-options'), 'nosniff');
    assert.ok(map.get('content-security-policy')?.includes("object-src 'none'"));
    assert.ok(map.get('content-security-policy')?.includes("frame-ancestors 'none'"));

    const apiRule = rules.find((r) => r.source === '/api/(.*)');
    assert.ok(apiRule, 'API header rule exists');
    const apiMap = new Map(apiRule.headers.map((h) => [h.key.toLowerCase(), h.value]));
    assert.match(apiMap.get('cache-control') || '', /no-store/);
  });
});
