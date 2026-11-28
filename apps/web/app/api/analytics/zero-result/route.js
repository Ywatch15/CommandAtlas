import { prisma } from '../../../../lib/prisma.js';
import { hasDangerousKeys } from '@commandatlas/shared/security.js';

export async function POST(request) {
  try {
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== 'object' || Array.isArray(body) || hasDangerousKeys(body)) {
      return Response.json({ error: 'Invalid payload' }, { status: 400 });
    }

    const raw = typeof body.query === 'string' ? body.query : '';
    const sanitized = raw.toLowerCase().trim().slice(0, 100);
    if (!sanitized || sanitized.length < 2) {
      return Response.json({ error: 'Empty query' }, { status: 400 });
    }

    const existing = await prisma.zeroResultQuery.findUnique({
      where: { queryText: sanitized },
    });

    if (existing) {
      await prisma.zeroResultQuery.update({
        where: { id: existing.id },
        data: {
          count: { increment: 1 },
          lastQueriedAt: new Date(),
        },
      });
    } else {
      await prisma.zeroResultQuery.create({
        data: {
          queryText: sanitized,
          count: 1,
          lastQueriedAt: new Date(),
        },
      });
    }

    return Response.json({ success: true });
  } catch {
    // Graceful no-op when DB is unavailable in local-only mode
    return Response.json({ success: false }, { status: 202 });
  }
}
