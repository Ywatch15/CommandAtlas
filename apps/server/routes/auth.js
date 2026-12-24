import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { prisma } from '../lib/prisma.js';
import { User } from '../models/User.js';
import { sendMail } from '../lib/mail.js';
import { createRateLimiter } from '../middleware/rateLimit.js';
import {
  DUMMY_BCRYPT_HASH,
  createOpaqueToken,
  generatePkcePair,
  hashTokenSha256,
  safeEqualStrings,
  signAuthToken,
  signOfflineGraceSnapshot,
  verifyAuthToken,
} from '@commandatlas/shared/node-security.js';
import {
  MAX_PASSWORD_BYTES,
  getTrustedClientIp,
  hasDangerousKeys,
  validateEmail,
  validatePassword,
  validateUsername,
} from '@commandatlas/shared/security.js';
import {
  AUTH_COOKIE_NAME,
  OFFLINE_GRACE_MS,
  REFRESH_COOKIE_NAME,
} from '@commandatlas/shared/auth.js';

const router = Router();
const authLimiter = createRateLimiter({ windowMs: 15 * 60 * 1000, maxIp: 40, maxAccount: 10 });
const sensitiveLimiter = createRateLimiter({ windowMs: 60 * 60 * 1000, maxIp: 20, maxAccount: 5 });

const EMAIL_TOKEN_TTL_MS = 60 * 60 * 1000; // 1 hour
const REFRESH_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 days
const OAUTH_COOKIE_TTL_MS = 10 * 60 * 1000; // 10 minutes
const isProd = () => process.env.NODE_ENV === 'production';

function getFrontendUrl() {
  return (process.env.FRONTEND_URL || 'http://localhost:3000')
    .split(',')[0]
    .trim()
    .replace(/\/$/, '');
}

function getCallbackBaseUrl() {
  return (
    process.env.OAUTH_CALLBACK_BASE_URL || `http://localhost:${process.env.PORT || 3001}`
  ).replace(/\/$/, '');
}

function parseCookies(cookieHeader) {
  const out = {};
  if (!cookieHeader || typeof cookieHeader !== 'string') return out;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    try {
      out[key] = decodeURIComponent(val);
    } catch {
      out[key] = val;
    }
  }
  return out;
}

function setRefreshCookie(res, rawRefreshToken) {
  res.cookie(REFRESH_COOKIE_NAME, rawRefreshToken, {
    httpOnly: true,
    sameSite: 'lax',
    secure: isProd(),
    path: '/api',
    maxAge: REFRESH_TTL_MS,
  });
}

function setPresenceCookie(res) {
  res.cookie(AUTH_COOKIE_NAME, '1', {
    httpOnly: false,
    sameSite: 'lax',
    secure: isProd(),
    path: '/',
    maxAge: REFRESH_TTL_MS,
  });
}

function clearAuthCookies(res) {
  res.clearCookie(REFRESH_COOKIE_NAME, { path: '/api', sameSite: 'lax', secure: isProd() });
  res.clearCookie(AUTH_COOKIE_NAME, { path: '/', sameSite: 'lax', secure: isProd() });
}

function summarizeDevice(userAgent) {
  if (!userAgent || typeof userAgent !== 'string') return 'Unknown device';
  const ua = userAgent.toLowerCase();
  const os = ua.includes('windows')
    ? 'Windows'
    : ua.includes('mac os')
      ? 'macOS'
      : ua.includes('android')
        ? 'Android'
        : ua.includes('iphone') || ua.includes('ipad')
          ? 'iOS'
          : ua.includes('linux')
            ? 'Linux'
            : 'Device';
  const browser = ua.includes('edg/')
    ? 'Edge'
    : ua.includes('firefox/')
      ? 'Firefox'
      : ua.includes('chrome/')
        ? 'Chrome'
        : ua.includes('safari/')
          ? 'Safari'
          : 'Browser';
  return `${browser} on ${os}`;
}

function getClientMeta(req) {
  const userAgent =
    typeof req.headers['user-agent'] === 'string' ? req.headers['user-agent'].slice(0, 300) : null;
  const ipAddress = getTrustedClientIp(req.headers, req.socket?.remoteAddress, {
    trustProxy: process.env.TRUST_PROXY === 'true',
  });
  return { userAgent, ipAddress, device: summarizeDevice(userAgent) };
}

async function issueSession(req, res, user) {
  const { token: rawRefresh, tokenHash } = createOpaqueToken(32);
  const { userAgent, ipAddress, device } = getClientMeta(req);
  const expiresAt = new Date(Date.now() + REFRESH_TTL_MS);

  const session = await prisma.session.create({
    data: {
      userId: user.id,
      refreshTokenHash: tokenHash,
      expiresAt,
      device,
      userAgent,
      ipAddress,
    },
  });

  setRefreshCookie(res, rawRefresh);
  setPresenceCookie(res);

  const accessToken = signAuthToken({ id: user.id, email: user.email, sid: session.id });
  const offlineGrace = signOfflineGraceSnapshot({
    userId: user.id,
    email: user.email,
    name: user.name || '',
    expiresAt: Date.now() + OFFLINE_GRACE_MS,
  });

  return { token: accessToken, sessionId: session.id, offlineGrace };
}

async function issueEmailToken(userId, type) {
  const { token, tokenHash } = createOpaqueToken(32);
  const expiresAt = new Date(Date.now() + EMAIL_TOKEN_TTL_MS);
  await prisma.emailToken.create({
    data: { userId, type, tokenHash, expiresAt },
  });
  return token;
}

function requireAuth(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  const token = authHeader.slice(7).trim();
  const decoded = verifyAuthToken(token);
  if (!decoded || !decoded.id) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  req.userId = decoded.id;
  req.sessionId = decoded.sid || null;
  return next();
}

// POST /api/auth/signup
router.post('/signup', authLimiter.middleware, async (req, res) => {
  try {
    const body = req.body;
    if (!body || typeof body !== 'object' || Array.isArray(body) || hasDangerousKeys(body)) {
      return res.status(400).json({ error: 'Invalid request payload.' });
    }

    const emailCheck = validateEmail(body.email);
    if (!emailCheck.ok) {
      return res.status(400).json({ error: emailCheck.error });
    }
    const passwordCheck = validatePassword(body.password);
    if (!passwordCheck.ok) {
      return res.status(400).json({ error: passwordCheck.error });
    }
    const nameCheck = validateUsername(body.name);
    if (!nameCheck.ok) {
      return res.status(400).json({ error: nameCheck.error });
    }

    const normalizedEmail = emailCheck.value;
    const existing = await prisma.user.findUnique({ where: { email: normalizedEmail } });
    if (existing) {
      // Generic message to avoid revealing account existence
      return res.status(400).json({ error: 'Unable to complete signup with those details.' });
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(body.password, salt);

    const user = await prisma.user.create({
      data: {
        email: normalizedEmail,
        passwordHash,
        name: nameCheck.value,
      },
    });

    try {
      const verifyToken = await issueEmailToken(user.id, 'verify_email');
      const link = `${getFrontendUrl()}/verify-email?token=${encodeURIComponent(verifyToken)}`;
      await sendMail({
        to: user.email,
        subject: 'Verify your CommandAtlas email',
        text: `Verify your email address (valid for 1 hour):\n${link}`,
      });
    } catch {
      // Do not fail signup if mail transport is unconfigured in dev
    }

    const safeUser = {
      id: user.id,
      email: user.email,
      name: user.name,
      emailVerifiedAt: user.emailVerifiedAt,
    };
    const { token, offlineGrace } = await issueSession(req, res, safeUser);

    return res.status(201).json({ user: safeUser, token, offlineGrace });
  } catch {
    return res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/auth/login
router.post('/login', authLimiter.middleware, async (req, res) => {
  try {
    const body = req.body;
    if (!body || typeof body !== 'object' || Array.isArray(body) || hasDangerousKeys(body)) {
      return res.status(400).json({ error: 'Invalid email or password' });
    }

    const emailCheck = validateEmail(body.email);
    const password = body.password;
    if (
      !emailCheck.ok ||
      typeof password !== 'string' ||
      password.length === 0 ||
      new TextEncoder().encode(password).length > MAX_PASSWORD_BYTES
    ) {
      return res.status(400).json({ error: 'Invalid email or password' });
    }

    const normalizedEmail = emailCheck.value;
    const userObj = await prisma.user.findUnique({ where: { email: normalizedEmail } });
    if (!userObj) {
      await bcrypt.compare(password, DUMMY_BCRYPT_HASH);
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const isValid = await User.verifyPassword(userObj, password);
    if (!isValid) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    await prisma.user.update({
      where: { id: userObj.id },
      data: { lastLoginAt: new Date() },
    });

    const safeUser = {
      id: userObj.id,
      email: userObj.email,
      name: userObj.name,
      emailVerifiedAt: userObj.emailVerifiedAt,
    };
    const { token, offlineGrace } = await issueSession(req, res, safeUser);

    return res.json({ user: safeUser, token, offlineGrace });
  } catch {
    return res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/auth/refresh — rotates httpOnly refresh cookie & returns fresh access token + offline grace
router.post('/refresh', authLimiter.middleware, async (req, res) => {
  try {
    const cookies = parseCookies(req.headers.cookie);
    const rawRefresh = cookies[REFRESH_COOKIE_NAME];
    if (!rawRefresh || typeof rawRefresh !== 'string') {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const tokenHash = hashTokenSha256(rawRefresh);
    const session = await prisma.session.findUnique({
      where: { refreshTokenHash: tokenHash },
      include: {
        user: { select: { id: true, email: true, name: true, emailVerifiedAt: true } },
      },
    });

    if (!session || session.revokedAt || session.expiresAt <= new Date() || !session.user) {
      clearAuthCookies(res);
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const { token: nextRefresh, tokenHash: nextHash } = createOpaqueToken(32);
    const nextExpiry = new Date(Date.now() + REFRESH_TTL_MS);
    await prisma.session.update({
      where: { id: session.id },
      data: {
        refreshTokenHash: nextHash,
        expiresAt: nextExpiry,
        lastUsedAt: new Date(),
      },
    });

    setRefreshCookie(res, nextRefresh);
    setPresenceCookie(res);

    const token = signAuthToken({
      id: session.user.id,
      email: session.user.email,
      sid: session.id,
    });
    const offlineGrace = signOfflineGraceSnapshot({
      userId: session.user.id,
      email: session.user.email,
      name: session.user.name || '',
      expiresAt: Date.now() + OFFLINE_GRACE_MS,
    });

    return res.json({ user: session.user, token, offlineGrace });
  } catch {
    return res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/auth/verify-email
router.post('/verify-email', sensitiveLimiter.middleware, async (req, res) => {
  try {
    const rawToken = req.body && typeof req.body.token === 'string' ? req.body.token.trim() : '';
    if (!rawToken) {
      return res.status(400).json({ error: 'Invalid or expired verification link.' });
    }
    const tokenHash = hashTokenSha256(rawToken);
    const record = await prisma.emailToken.findUnique({ where: { tokenHash } });
    if (
      !record ||
      record.type !== 'verify_email' ||
      record.usedAt ||
      record.expiresAt <= new Date()
    ) {
      return res.status(400).json({ error: 'Invalid or expired verification link.' });
    }

    await prisma.$transaction([
      prisma.emailToken.update({ where: { id: record.id }, data: { usedAt: new Date() } }),
      prisma.user.update({ where: { id: record.userId }, data: { emailVerifiedAt: new Date() } }),
    ]);

    return res.json({ ok: true, message: 'Email verified.' });
  } catch {
    return res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/auth/resend-verification
router.post('/resend-verification', requireAuth, sensitiveLimiter.middleware, async (req, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.userId },
      select: { id: true, email: true, emailVerifiedAt: true },
    });
    if (!user) return res.status(401).json({ error: 'Unauthorized' });
    if (user.emailVerifiedAt) {
      return res.json({ ok: true, message: 'Email is already verified.' });
    }
    const verifyToken = await issueEmailToken(user.id, 'verify_email');
    const link = `${getFrontendUrl()}/verify-email?token=${encodeURIComponent(verifyToken)}`;
    await sendMail({
      to: user.email,
      subject: 'Verify your CommandAtlas email',
      text: `Verify your email address (valid for 1 hour):\n${link}`,
    });
    return res.json({ ok: true, message: 'Verification email sent.' });
  } catch {
    return res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/auth/forgot-password — always returns generic 200 to prevent email enumeration
router.post('/forgot-password', sensitiveLimiter.middleware, async (req, res) => {
  const genericMsg = 'If an account matches that email, a password reset link has been sent.';
  try {
    const emailCheck = validateEmail(req.body?.email);
    if (!emailCheck.ok) {
      return res.json({ ok: true, message: genericMsg });
    }

    const user = await prisma.user.findUnique({
      where: { email: emailCheck.value },
      select: { id: true, email: true },
    });
    if (user) {
      const resetToken = await issueEmailToken(user.id, 'reset_password');
      const link = `${getFrontendUrl()}/reset-password?token=${encodeURIComponent(resetToken)}`;
      try {
        await sendMail({
          to: user.email,
          subject: 'Reset your CommandAtlas password',
          text: `Reset your password (valid for 1 hour):\n${link}`,
        });
      } catch {
        // Keep response generic even if mail fails
      }
    }

    return res.json({ ok: true, message: genericMsg });
  } catch {
    return res.json({ ok: true, message: genericMsg });
  }
});

// POST /api/auth/reset-password — single-use 1h hashed token; revokes all existing sessions
router.post('/reset-password', sensitiveLimiter.middleware, async (req, res) => {
  try {
    const rawToken = req.body && typeof req.body.token === 'string' ? req.body.token.trim() : '';
    const passwordCheck = validatePassword(req.body?.password);
    if (!passwordCheck.ok) {
      return res.status(400).json({ error: passwordCheck.error });
    }
    if (!rawToken) {
      return res.status(400).json({ error: 'Invalid or expired reset link.' });
    }

    const tokenHash = hashTokenSha256(rawToken);
    const record = await prisma.emailToken.findUnique({ where: { tokenHash } });
    if (
      !record ||
      record.type !== 'reset_password' ||
      record.usedAt ||
      record.expiresAt <= new Date()
    ) {
      return res.status(400).json({ error: 'Invalid or expired reset link.' });
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(req.body.password, salt);

    await prisma.$transaction([
      prisma.emailToken.update({ where: { id: record.id }, data: { usedAt: new Date() } }),
      prisma.user.update({ where: { id: record.userId }, data: { passwordHash } }),
      prisma.session.updateMany({
        where: { userId: record.userId, revokedAt: null },
        data: { revokedAt: new Date() },
      }),
    ]);

    clearAuthCookies(res);
    return res.json({ ok: true, message: 'Password updated. Please sign in.' });
  } catch {
    return res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/auth/me — scoped strictly to req.userId
router.get('/me', requireAuth, async (req, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.userId },
      select: {
        id: true,
        email: true,
        name: true,
        emailVerifiedAt: true,
        createdAt: true,
        lastLoginAt: true,
        oauthAccounts: {
          select: { id: true, provider: true, email: true, createdAt: true },
        },
      },
    });
    if (!user) return res.status(401).json({ error: 'Unauthorized' });
    return res.json({ user });
  } catch {
    return res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/auth/sessions — list active sessions for current user only
router.get('/sessions', requireAuth, async (req, res) => {
  try {
    const sessions = await prisma.session.findMany({
      where: { userId: req.userId, revokedAt: null, expiresAt: { gt: new Date() } },
      orderBy: { lastUsedAt: 'desc' },
      select: {
        id: true,
        device: true,
        ipAddress: true,
        createdAt: true,
        lastUsedAt: true,
        expiresAt: true,
      },
    });
    return res.json({ sessions, currentSessionId: req.sessionId });
  } catch {
    return res.status(500).json({ error: 'Server error' });
  }
});

// DELETE /api/auth/sessions/:id — revoke single session owned by current user
router.delete('/sessions/:id', requireAuth, async (req, res) => {
  try {
    const targetId = String(req.params.id || '');
    const updated = await prisma.session.updateMany({
      where: { id: targetId, userId: req.userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    if (updated.count === 0) {
      return res.status(404).json({ error: 'Session not found' });
    }
    return res.json({ ok: true });
  } catch {
    return res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/auth/logout — revoke current session & clear cookies
router.post('/logout', async (req, res) => {
  try {
    const cookies = parseCookies(req.headers.cookie);
    const rawRefresh = cookies[REFRESH_COOKIE_NAME];
    if (rawRefresh) {
      const tokenHash = hashTokenSha256(rawRefresh);
      await prisma.session.updateMany({
        where: { refreshTokenHash: tokenHash, revokedAt: null },
        data: { revokedAt: new Date() },
      });
    }
  } catch {
    // Always clear cookies even if DB revocation fails
  }
  clearAuthCookies(res);
  return res.json({ message: 'Logged out successfully' });
});

// POST /api/auth/logout-all — revoke every session owned by req.userId
router.post('/logout-all', requireAuth, async (req, res) => {
  try {
    await prisma.session.updateMany({
      where: { userId: req.userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    clearAuthCookies(res);
    return res.json({ ok: true, message: 'Signed out of all devices.' });
  } catch {
    return res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/auth/export — export authenticated user's own data as JSON
router.get('/export', requireAuth, async (req, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.userId },
      select: {
        id: true,
        email: true,
        name: true,
        emailVerifiedAt: true,
        createdAt: true,
        lastLoginAt: true,
        bookmarks: { select: { commandSlug: true, createdAt: true } },
        notes: { select: { commandSlug: true, content: true, updatedAt: true } },
        learningProgress: { select: { pathSlug: true, stepIndex: true, completedAt: true } },
        oauthAccounts: { select: { provider: true, email: true, createdAt: true } },
      },
    });
    if (!user) return res.status(404).json({ error: 'Account not found' });
    res.setHeader('Content-Disposition', 'attachment; filename="commandatlas-account-export.json"');
    return res.json({ exportedAt: new Date().toISOString(), account: user });
  } catch {
    return res.status(500).json({ error: 'Server error' });
  }
});

// DELETE /api/auth/account — hard delete user and all cascading records
router.delete('/account', requireAuth, async (req, res) => {
  try {
    const confirm = req.body && typeof req.body.confirm === 'string' ? req.body.confirm.trim() : '';
    if (confirm !== 'DELETE') {
      return res.status(400).json({ error: 'Please type DELETE to confirm account deletion.' });
    }
    await prisma.user.delete({ where: { id: req.userId } });
    clearAuthCookies(res);
    return res.json({ ok: true, message: 'Account permanently deleted.' });
  } catch {
    return res.status(500).json({ error: 'Server error' });
  }
});

// OAuth 2.0 Authorization Code flow with PKCE + state (GitHub & Google)
const OAUTH_CONFIG = {
  github: {
    authUrl: 'https://github.com/login/oauth/authorize',
    tokenUrl: 'https://github.com/login/oauth/access_token',
    scope: 'read:user user:email',
    clientIdEnv: 'GITHUB_CLIENT_ID',
    clientSecretEnv: 'GITHUB_CLIENT_SECRET',
  },
  google: {
    authUrl: 'https://accounts.google.com/o/oauth2/v2/auth',
    tokenUrl: 'https://oauth2.googleapis.com/token',
    scope: 'openid email profile',
    clientIdEnv: 'GOOGLE_CLIENT_ID',
    clientSecretEnv: 'GOOGLE_CLIENT_SECRET',
  },
};

router.get('/oauth/:provider', authLimiter.middleware, (req, res) => {
  const provider = String(req.params.provider || '').toLowerCase();
  const cfg = OAUTH_CONFIG[provider];
  if (!cfg) {
    return res.status(404).json({ error: 'Unsupported OAuth provider' });
  }
  const clientId = process.env[cfg.clientIdEnv];
  if (!clientId) {
    return res.status(503).json({ error: `${provider} OAuth is not configured on this server.` });
  }

  const { codeVerifier, codeChallenge, state } = generatePkcePair();
  const redirectUri = `${getCallbackBaseUrl()}/api/auth/oauth/${provider}/callback`;

  res.cookie(`ca_oauth_state_${provider}`, state, {
    httpOnly: true,
    sameSite: 'lax',
    secure: isProd(),
    path: '/api',
    maxAge: OAUTH_COOKIE_TTL_MS,
  });
  res.cookie(`ca_oauth_verifier_${provider}`, codeVerifier, {
    httpOnly: true,
    sameSite: 'lax',
    secure: isProd(),
    path: '/api',
    maxAge: OAUTH_COOKIE_TTL_MS,
  });

  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: 'code',
    scope: cfg.scope,
    state,
    code_challenge: codeChallenge,
    code_challenge_method: 'S256',
  });
  return res.redirect(`${cfg.authUrl}?${params.toString()}`);
});

router.get('/oauth/:provider/callback', authLimiter.middleware, async (req, res) => {
  const provider = String(req.params.provider || '').toLowerCase();
  const cfg = OAUTH_CONFIG[provider];
  const frontendUrl = getFrontendUrl();
  if (!cfg) return res.redirect(`${frontendUrl}/login?error=oauth_provider`);

  const cookies = parseCookies(req.headers.cookie);
  const expectedState = cookies[`ca_oauth_state_${provider}`];
  const codeVerifier = cookies[`ca_oauth_verifier_${provider}`];
  const returnedState = typeof req.query.state === 'string' ? req.query.state : '';
  const code = typeof req.query.code === 'string' ? req.query.code : '';

  res.clearCookie(`ca_oauth_state_${provider}`, { path: '/api' });
  res.clearCookie(`ca_oauth_verifier_${provider}`, { path: '/api' });

  if (!code || !expectedState || !codeVerifier || !safeEqualStrings(expectedState, returnedState)) {
    return res.redirect(`${frontendUrl}/login?error=oauth_state`);
  }

  try {
    const clientId = process.env[cfg.clientIdEnv];
    const clientSecret = process.env[cfg.clientSecretEnv];
    const redirectUri = `${getCallbackBaseUrl()}/api/auth/oauth/${provider}/callback`;
    if (!clientId || !clientSecret) {
      return res.redirect(`${frontendUrl}/login?error=oauth_config`);
    }

    const tokenRes = await fetch(cfg.tokenUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' },
      body: new URLSearchParams({
        client_id: clientId,
        client_secret: clientSecret,
        code,
        redirect_uri: redirectUri,
        grant_type: 'authorization_code',
        code_verifier: codeVerifier,
      }),
    });
    const tokenData = await tokenRes.json();
    const accessToken = tokenData.access_token;
    if (!accessToken) {
      return res.redirect(`${frontendUrl}/login?error=oauth_token`);
    }

    let providerAccountId = '';
    let email = '';
    let name = '';

    if (provider === 'github') {
      const profileRes = await fetch('https://api.github.com/user', {
        headers: { Authorization: `Bearer ${accessToken}`, Accept: 'application/json' },
      });
      const profile = await profileRes.json();
      providerAccountId = String(profile.id || '');
      name = String(profile.name || profile.login || '').slice(0, 50);
      email = String(profile.email || '').toLowerCase();
      if (!email) {
        const emailsRes = await fetch('https://api.github.com/user/emails', {
          headers: { Authorization: `Bearer ${accessToken}`, Accept: 'application/json' },
        });
        const emails = await emailsRes.json();
        const primary = Array.isArray(emails) ? emails.find((e) => e.primary && e.verified) : null;
        email = primary ? String(primary.email).toLowerCase() : '';
      }
    } else {
      const profileRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      const profile = await profileRes.json();
      providerAccountId = String(profile.sub || '');
      email = String(profile.email || '').toLowerCase();
      name = String(profile.name || '').slice(0, 50);
    }

    if (!providerAccountId || !email) {
      return res.redirect(`${frontendUrl}/login?error=oauth_profile`);
    }

    const oauthLink = await prisma.oAuthAccount.findUnique({
      where: { provider_providerAccountId: { provider, providerAccountId } },
      include: { user: true },
    });

    let user;
    if (oauthLink) {
      user = oauthLink.user;
    } else {
      user = await prisma.user.findUnique({ where: { email } });
      if (!user) {
        const { token: randomPw } = createOpaqueToken(24);
        const passwordHash = await bcrypt.hash(randomPw, 10);
        user = await prisma.user.create({
          data: { email, name, passwordHash, emailVerifiedAt: new Date() },
        });
      }
      await prisma.oAuthAccount.create({
        data: { userId: user.id, provider, providerAccountId, email },
      });
    }

    await issueSession(req, res, { id: user.id, email: user.email, name: user.name || '' });
    return res.redirect(`${frontendUrl}/account?oauth=success`);
  } catch {
    return res.redirect(`${frontendUrl}/login?error=oauth_failed`);
  }
});

export default router;
