import express from 'express';
import { prisma } from '../lib/prisma.js';
import { csrfProtection } from '../middleware/csrf.js';
import { safeEqualStrings } from '@commandatlas/shared/node-security.js';
import { hasDangerousKeys, validateUsername } from '@commandatlas/shared/security.js';

const router = express.Router();
const ALLOWED_STATUSES = new Set(['pending', 'approved', 'rejected', 'merged']);

// GET /api/contributions — list contributions
router.get('/', async (req, res) => {
  try {
    const list = await prisma.contribution.findMany({
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
    res.json({ contributions: list });
  } catch {
    res.status(500).json({ error: 'Failed to fetch contributions' });
  }
});

// POST /api/contributions/webhook — receive GitHub PR metadata webhook
router.post('/webhook', csrfProtection, async (req, res) => {
  try {
    const configuredSecret = process.env.CONTRIBUTION_WEBHOOK_SECRET;
    if (configuredSecret || process.env.NODE_ENV === 'production') {
      const providedSecret = req.headers['x-webhook-secret'];
      if (!configuredSecret || !safeEqualStrings(providedSecret, configuredSecret)) {
        return res.status(401).json({ error: 'Invalid webhook secret' });
      }
    }

    const body = req.body;
    if (!body || typeof body !== 'object' || Array.isArray(body) || hasDangerousKeys(body)) {
      return res.status(400).json({ error: 'Invalid webhook payload' });
    }

    const { prNumber, prUrl, contributorHandle, status, reviewNotes } = body;
    const handleCheck = validateUsername(contributorHandle);
    if (
      !Number.isInteger(prNumber) ||
      prNumber <= 0 ||
      typeof prUrl !== 'string' ||
      !prUrl.startsWith('https://github.com/') ||
      prUrl.length > 300 ||
      !handleCheck.ok ||
      !handleCheck.value
    ) {
      return res.status(400).json({ error: 'Missing or invalid PR metadata fields' });
    }

    const safeStatus = ALLOWED_STATUSES.has(status) ? status : 'pending';
    const safeNotes = typeof reviewNotes === 'string' ? reviewNotes.slice(0, 2000) : '';

    const contribution = await prisma.contribution.upsert({
      where: { prNumber },
      update: {
        prUrl,
        contributorHandle: handleCheck.value,
        status: safeStatus,
        reviewNotes: safeNotes,
      },
      create: {
        prNumber,
        prUrl,
        contributorHandle: handleCheck.value,
        status: safeStatus,
        reviewNotes: safeNotes,
      },
    });

    res.json({ success: true, contribution });
  } catch {
    res.status(500).json({ error: 'Failed to record contribution metadata' });
  }
});

export default router;
