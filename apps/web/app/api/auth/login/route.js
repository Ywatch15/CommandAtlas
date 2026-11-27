import bcrypt from 'bcryptjs';
import { prisma } from '../../../../lib/prisma.js';
import { signAuthToken } from '../../../../lib/server-auth.js';
import { DUMMY_BCRYPT_HASH } from '@commandatlas/shared/node-security.js';
import {
  MAX_PASSWORD_BYTES,
  hasDangerousKeys,
  validateEmail,
} from '@commandatlas/shared/security.js';

const NO_STORE_HEADERS = { 'Cache-Control': 'no-store, no-cache, must-revalidate, private' };

export async function POST(request) {
  try {
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== 'object' || Array.isArray(body) || hasDangerousKeys(body)) {
      return Response.json(
        { error: 'Invalid email or password' },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    const emailCheck = validateEmail(body.email);
    const password = body.password;
    if (
      !emailCheck.ok ||
      typeof password !== 'string' ||
      password.length === 0 ||
      new TextEncoder().encode(password).length > MAX_PASSWORD_BYTES
    ) {
      return Response.json(
        { error: 'Invalid email or password' },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    const normalizedEmail = emailCheck.value;
    const userObj = await prisma.user.findUnique({ where: { email: normalizedEmail } });
    if (!userObj) {
      // Equalize bcrypt work on missing-user branch to prevent account enumeration timing leaks
      await bcrypt.compare(password, DUMMY_BCRYPT_HASH);
      return Response.json(
        { error: 'Invalid email or password' },
        { status: 401, headers: NO_STORE_HEADERS }
      );
    }

    const isValid = await bcrypt.compare(password, userObj.passwordHash);
    if (!isValid) {
      return Response.json(
        { error: 'Invalid email or password' },
        { status: 401, headers: NO_STORE_HEADERS }
      );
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

    return Response.json({ user: safeUser, token }, { status: 200, headers: NO_STORE_HEADERS });
  } catch {
    return Response.json({ error: 'Server error' }, { status: 500, headers: NO_STORE_HEADERS });
  }
}
