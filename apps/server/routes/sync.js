import { Router } from 'express';
import { prisma } from '../lib/prisma.js';
import { verifyAuthToken } from '@commandatlas/shared/node-security.js';
import {
  MAX_NOTE_LENGTH,
  MAX_SYNC_BATCH_SIZE,
  hasDangerousKeys,
  isValidCommandSlug,
} from '@commandatlas/shared/security.js';

const router = Router();

function requireAuth(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  const token = authHeader.slice(7).trim();
  const decoded = verifyAuthToken(token);
  if (!decoded || !decoded.id) {
    return res.status(401).json({ error: 'Token expired or invalid' });
  }
  req.userId = decoded.id;
  next();
}

// GET /api/sync/pull — fetch all user data from server
router.get('/pull', requireAuth, async (req, res) => {
  try {
    const bookmarks = await prisma.bookmark.findMany({ where: { userId: req.userId } });
    const notes = await prisma.note.findMany({ where: { userId: req.userId } });
    return res.json({ bookmarks, notes });
  } catch {
    return res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/sync/push — last-write-wins update
router.post('/push', requireAuth, async (req, res) => {
  try {
    const body = req.body;
    if (!body || typeof body !== 'object' || Array.isArray(body) || hasDangerousKeys(body)) {
      return res.status(400).json({ error: 'Invalid sync payload' });
    }

    const bookmarks = body.bookmarks ?? [];
    const notes = body.notes ?? [];
    if (
      !Array.isArray(bookmarks) ||
      !Array.isArray(notes) ||
      bookmarks.length > MAX_SYNC_BATCH_SIZE ||
      notes.length > MAX_SYNC_BATCH_SIZE
    ) {
      return res.status(400).json({ error: 'Invalid sync payload bounds' });
    }

    for (const bm of bookmarks) {
      if (!bm || typeof bm !== 'object' || !isValidCommandSlug(bm.commandSlug)) continue;
      if (bm.deleted) {
        await prisma.bookmark.deleteMany({
          where: { userId: req.userId, commandSlug: bm.commandSlug },
        });
      } else {
        await prisma.bookmark.upsert({
          where: {
            userId_commandSlug: { userId: req.userId, commandSlug: bm.commandSlug },
          },
          update: {
            createdAt: bm.createdAt ? new Date(bm.createdAt) : new Date(),
          },
          create: {
            userId: req.userId,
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
          where: { userId: req.userId, commandSlug: note.commandSlug },
        });
      } else if (typeof note.content === 'string' && note.content.length <= MAX_NOTE_LENGTH) {
        // Find existing note for this user+slug
        const existing = await prisma.note.findFirst({
          where: { userId: req.userId, commandSlug: note.commandSlug },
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
              userId: req.userId,
              commandSlug: note.commandSlug,
              content: note.content,
            },
          });
        }
      }
    }

    return res.json({ success: true, syncedAt: new Date().toISOString() });
  } catch {
    return res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/sync/merge — ARCHITECTURE §7 / ADR-009 Account Merge on First Login
router.post('/merge', requireAuth, async (req, res) => {
  try {
    const body = req.body;
    if (!body || typeof body !== 'object' || Array.isArray(body) || hasDangerousKeys(body)) {
      return res.status(400).json({ error: 'Invalid merge payload' });
    }

    const localBookmarks = body.localBookmarks ?? [];
    const localNotes = body.localNotes ?? [];
    if (
      !Array.isArray(localBookmarks) ||
      !Array.isArray(localNotes) ||
      localBookmarks.length > MAX_SYNC_BATCH_SIZE ||
      localNotes.length > MAX_SYNC_BATCH_SIZE
    ) {
      return res.status(400).json({ error: 'Invalid merge payload bounds' });
    }

    let mergedCount = 0;

    for (const bm of localBookmarks) {
      if (bm && typeof bm === 'object' && isValidCommandSlug(bm.commandSlug)) {
        await prisma.bookmark.upsert({
          where: {
            userId_commandSlug: { userId: req.userId, commandSlug: bm.commandSlug },
          },
          update: {},
          create: {
            userId: req.userId,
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
          where: { userId: req.userId, commandSlug: note.commandSlug },
        });
        if (!existing) {
          await prisma.note.create({
            data: {
              userId: req.userId,
              commandSlug: note.commandSlug,
              content: note.content,
            },
          });
        }
        mergedCount++;
      }
    }

    return res.json({
      success: true,
      mergedCount,
      message: `Successfully merged ${mergedCount} local item(s) to your account`,
    });
  } catch {
    return res.status(500).json({ error: 'Server error' });
  }
});

export default router;
