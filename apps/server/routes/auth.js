import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { prisma } from '../lib/prisma.js';
import { User } from '../models/User.js';
import {
  DUMMY_BCRYPT_HASH,
  signAuthToken,
  verifyAuthToken,
} from '@commandatlas/shared/node-security.js';
import {
  MAX_PASSWORD_BYTES,
  hasDangerousKeys,
  validateEmail,
  validatePassword,
  validateUsername,
} from '@commandatlas/shared/security.js';

const router = Router();

// POST /api/auth/signup
router.post('/signup', async (req, res) => {
  try {
    const body = req.body;
    if (!body || typeof body !== 'object' || Array.isArray(body) || hasDangerousKeys(body)) {
      return res.status(400).json({ error: 'Invalid request payload.' });
    }

    const emailCheck = validateEmail(body.email);
    const passwordCheck = validatePassword(body.password);
    if (!emailCheck.ok || !passwordCheck.ok) {
      return res.status(400).json({ error: passwordCheck.error || emailCheck.error });
    }

    const nameCheck = validateUsername(body.name);
    if (!nameCheck.ok) {
      return res.status(400).json({ error: nameCheck.error });
    }

    const normalizedEmail = emailCheck.value;
    const existing = await prisma.user.findUnique({ where: { email: normalizedEmail } });
    if (existing) {
      return res.status(400).json({ error: 'Invalid email or password' });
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

    const safeUser = { id: user.id, email: user.email, name: user.name };
    const token = signAuthToken({ id: safeUser.id, email: safeUser.email });

    return res.status(201).json({ user: safeUser, token });
  } catch {
    return res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/auth/login
router.post('/login', async (req, res) => {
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
    };

    const token = signAuthToken({ id: safeUser.id, email: safeUser.email });

    return res.json({ user: safeUser, token });
  } catch {
    return res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/auth/me
router.get('/me', async (req, res) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  const token = authHeader.slice(7).trim();
  try {
    const decoded = verifyAuthToken(token);
    if (!decoded || !decoded.id) {
      return res.status(401).json({ error: 'Unauthorized' });
    }
    const user = await prisma.user.findUnique({
      where: { id: decoded.id },
      select: { id: true, email: true, name: true },
    });
    if (!user) return res.status(401).json({ error: 'Unauthorized' });
    return res.json({ user });
  } catch {
    return res.status(401).json({ error: 'Unauthorized' });
  }
});

// POST /api/auth/logout
router.post('/logout', (_req, res) => {
  return res.json({ message: 'Logged out successfully' });
});

export default router;
