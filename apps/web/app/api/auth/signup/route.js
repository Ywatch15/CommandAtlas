import bcrypt from 'bcryptjs';
import { prisma } from '../../../../lib/prisma.js';
import { signAuthToken } from '../../../../lib/server-auth.js';
import {
  hasDangerousKeys,
  validateEmail,
  validatePassword,
  validateUsername,
} from '@commandatlas/shared/security.js';

const NO_STORE_HEADERS = { 'Cache-Control': 'no-store, no-cache, must-revalidate, private' };

export async function POST(request) {
  try {
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== 'object' || Array.isArray(body) || hasDangerousKeys(body)) {
      return Response.json(
        { error: 'Invalid request payload.' },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    const emailCheck = validateEmail(body.email);
    const passwordCheck = validatePassword(body.password);
    if (!emailCheck.ok || !passwordCheck.ok) {
      return Response.json(
        { error: passwordCheck.error || emailCheck.error },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    const nameCheck = validateUsername(body.name);
    if (!nameCheck.ok) {
      return Response.json({ error: nameCheck.error }, { status: 400, headers: NO_STORE_HEADERS });
    }

    const normalizedEmail = emailCheck.value;
    const existing = await prisma.user.findUnique({ where: { email: normalizedEmail } });
    if (existing) {
      return Response.json(
        { error: 'An account with this email already exists.' },
        { status: 400, headers: NO_STORE_HEADERS }
      );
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

    return Response.json({ user: safeUser, token }, { status: 201, headers: NO_STORE_HEADERS });
  } catch {
    return Response.json({ error: 'Server error' }, { status: 500, headers: NO_STORE_HEADERS });
  }
}
