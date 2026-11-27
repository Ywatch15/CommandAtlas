import { prisma } from '../../../../lib/prisma.js';
import { getAuthenticatedUser } from '../../../../lib/server-auth.js';
import {
  MAX_NOTE_LENGTH,
  MAX_SYNC_BATCH_SIZE,
  hasDangerousKeys,
  isValidCommandSlug,
} from '@commandatlas/shared/security.js';

export async function POST(request) {
  try {
    const user = getAuthenticatedUser(request);
    if (!user || !user.id) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json().catch(() => null);
    if (!body || typeof body !== 'object' || Array.isArray(body) || hasDangerousKeys(body)) {
      return Response.json({ error: 'Invalid merge payload' }, { status: 400 });
    }

    const localBookmarks = body.localBookmarks ?? [];
    const localNotes = body.localNotes ?? [];
    if (
      !Array.isArray(localBookmarks) ||
      !Array.isArray(localNotes) ||
      localBookmarks.length > MAX_SYNC_BATCH_SIZE ||
      localNotes.length > MAX_SYNC_BATCH_SIZE
    ) {
      return Response.json({ error: 'Invalid merge payload bounds' }, { status: 400 });
    }

    let mergedCount = 0;

    for (const bm of localBookmarks) {
      if (bm && typeof bm === 'object' && isValidCommandSlug(bm.commandSlug)) {
        await prisma.bookmark.upsert({
          where: {
            userId_commandSlug: { userId: user.id, commandSlug: bm.commandSlug },
          },
          update: {},
          create: {
            userId: user.id,
            commandSlug: bm.commandSlug,
            createdAt: bm.createdAt ? new Date(bm.createdAt) : new Date(),
          },
        });
        mergedCount++;
      }
    }

    for (const note of localNotes) {
      if (
        note &&
        typeof note === 'object' &&
        isValidCommandSlug(note.commandSlug) &&
        typeof note.content === 'string' &&
        note.content.length > 0 &&
        note.content.length <= MAX_NOTE_LENGTH
      ) {
        const existing = await prisma.note.findFirst({
          where: { userId: user.id, commandSlug: note.commandSlug },
        });
        if (!existing) {
          await prisma.note.create({
            data: {
              userId: user.id,
              commandSlug: note.commandSlug,
              content: note.content,
            },
          });
        }
        mergedCount++;
      }
    }

    return Response.json({
      success: true,
      mergedCount,
      message: `Successfully merged ${mergedCount} local item(s) to your account`,
    });
  } catch {
    return Response.json({ error: 'Server error' }, { status: 500 });
  }
}
