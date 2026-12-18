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
      return Response.json({ error: 'Invalid sync payload' }, { status: 400 });
    }

    const bookmarks = body.bookmarks ?? [];
    const notes = body.notes ?? [];
    const reviewCards = body.reviewCards ?? [];
    if (
      !Array.isArray(bookmarks) ||
      !Array.isArray(notes) ||
      !Array.isArray(reviewCards) ||
      bookmarks.length > MAX_SYNC_BATCH_SIZE ||
      notes.length > MAX_SYNC_BATCH_SIZE ||
      reviewCards.length > MAX_SYNC_BATCH_SIZE
    ) {
      return Response.json({ error: 'Invalid sync payload bounds' }, { status: 400 });
    }

    for (const bm of bookmarks) {
      if (!bm || typeof bm !== 'object' || !isValidCommandSlug(bm.commandSlug)) continue;
      if (bm.deleted) {
        await prisma.bookmark.deleteMany({
          where: { userId: user.id, commandSlug: bm.commandSlug },
        });
      } else {
        await prisma.bookmark.upsert({
          where: {
            userId_commandSlug: { userId: user.id, commandSlug: bm.commandSlug },
          },
          update: {
            createdAt: bm.createdAt ? new Date(bm.createdAt) : new Date(),
          },
          create: {
            userId: user.id,
            commandSlug: bm.commandSlug,
            createdAt: bm.createdAt ? new Date(bm.createdAt) : new Date(),
          },
        });
      }
    }

    for (const note of notes) {
      if (!note || typeof note !== 'object' || !isValidCommandSlug(note.commandSlug)) continue;
      if (note.deleted || !note.content) {
        await prisma.note.deleteMany({
          where: { userId: user.id, commandSlug: note.commandSlug },
        });
      } else if (typeof note.content === 'string' && note.content.length <= MAX_NOTE_LENGTH) {
        const existing = await prisma.note.findFirst({
          where: { userId: user.id, commandSlug: note.commandSlug },
        });
        if (existing) {
          await prisma.note.update({
            where: { id: existing.id },
            data: {
              content: note.content,
              updatedAt: note.updatedAt ? new Date(note.updatedAt) : new Date(),
            },
          });
        } else {
          await prisma.note.create({
            data: {
              userId: user.id,
              commandSlug: note.commandSlug,
              content: note.content,
            },
          });
        }
      }
    }

    for (const rc of reviewCards) {
      if (
        !rc ||
        typeof rc !== 'object' ||
        typeof rc.id !== 'string' ||
        typeof rc.pathSlug !== 'string' ||
        !rc.pathSlug.startsWith('rd:') ||
        rc.pathSlug.length > 200
      ) {
        continue;
      }
      const prefix = `rd:${rc.id}|`;
      const existingProg = await prisma.learningProgress.findFirst({
        where: { userId: user.id, pathSlug: { startsWith: prefix } },
      });
      const completedAt = rc.updatedAt ? new Date(rc.updatedAt) : new Date();
      if (existingProg) {
        if (completedAt > existingProg.completedAt) {
          await prisma.learningProgress.update({
            where: { id: existingProg.id },
            data: {
              pathSlug: rc.pathSlug,
              stepIndex: Number(rc.stepIndex) || 0,
              completedAt,
            },
          });
        }
      } else {
        await prisma.learningProgress.create({
          data: {
            userId: user.id,
            pathSlug: rc.pathSlug,
            stepIndex: Number(rc.stepIndex) || 0,
            completedAt,
          },
        });
      }
    }

    return Response.json({ success: true, syncedAt: new Date().toISOString() }, { status: 200 });
  } catch {
    return Response.json({ error: 'Server error' }, { status: 500 });
  }
}
