import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Router } from 'express';
import { prisma } from '../lib/prisma.js';
import { verifyAuthToken } from '@commandatlas/shared/node-security.js';
import { checkCertificateEligibility } from '@commandatlas/shared/academy.js';
import { isValidCommandSlug } from '@commandatlas/shared/security.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ACADEMY_JSON = path.resolve(__dirname, '../../../generated/academy.json');

const router = Router();

function loadAcademyCatalog() {
  try {
    return JSON.parse(fs.readFileSync(ACADEMY_JSON, 'utf8'));
  } catch {
    return { sheets: [], courses: [], quizzes: [] };
  }
}

function requireAuth(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  const decoded = verifyAuthToken(authHeader.slice(7).trim());
  if (!decoded || !decoded.id) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  req.userId = decoded.id;
  return next();
}

// GET /api/academy/certificates/:id — public verification (name, course, date only)
router.get('/certificates/:id', async (req, res) => {
  try {
    const id = String(req.params.id || '').trim();
    if (!id || id.length > 64) {
      return res.status(404).json({ error: 'Certificate not found' });
    }
    const cert = await prisma.certificate.findUnique({
      where: { id },
      select: {
        id: true,
        courseSlug: true,
        displayName: true,
        issuedAt: true,
        isPublic: true,
      },
    });
    if (!cert) return res.status(404).json({ error: 'Certificate not found' });
    return res.json({ certificate: cert });
  } catch {
    return res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/academy/enroll — enroll current user in a course
router.post('/enroll', requireAuth, async (req, res) => {
  try {
    const courseSlug = String(req.body?.courseSlug || '').trim();
    if (!isValidCommandSlug(courseSlug)) {
      return res.status(400).json({ error: 'Invalid courseSlug' });
    }
    const enrollment = await prisma.enrollment.upsert({
      where: { userId_courseSlug: { userId: req.userId, courseSlug } },
      update: {},
      create: { userId: req.userId, courseSlug },
    });
    return res.json({ enrollment });
  } catch {
    return res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/academy/lessons/complete — record lesson completion scoped to req.userId
router.post('/lessons/complete', requireAuth, async (req, res) => {
  try {
    const courseSlug = String(req.body?.courseSlug || '').trim();
    const lessonSlug = String(req.body?.lessonSlug || '').trim();
    if (!isValidCommandSlug(courseSlug) || !isValidCommandSlug(lessonSlug)) {
      return res.status(400).json({ error: 'Invalid course or lesson slug' });
    }
    const record = await prisma.lessonProgress.upsert({
      where: {
        userId_courseSlug_lessonSlug: { userId: req.userId, courseSlug, lessonSlug },
      },
      update: { completedAt: new Date() },
      create: { userId: req.userId, courseSlug, lessonSlug },
    });
    return res.json({ lessonProgress: record });
  } catch {
    return res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/academy/quizzes/attempt — record quiz score scoped to req.userId
router.post('/quizzes/attempt', requireAuth, async (req, res) => {
  try {
    const quizId = String(req.body?.quizId || '').trim();
    const score = Number(req.body?.score);
    if (!quizId || quizId.length > 120 || !Number.isFinite(score) || score < 0 || score > 100) {
      return res.status(400).json({ error: 'Invalid quiz attempt payload' });
    }
    const attempt = await prisma.quizAttempt.create({
      data: { userId: req.userId, quizId, score: Math.round(score) },
    });
    return res.status(201).json({ attempt });
  } catch {
    return res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/academy/certificates/issue — honest Course Completion certificate issuance
router.post('/certificates/issue', requireAuth, async (req, res) => {
  try {
    const courseSlug = String(req.body?.courseSlug || '').trim();
    const isPublic = Boolean(req.body?.isPublic);
    if (!isValidCommandSlug(courseSlug)) {
      return res.status(400).json({ error: 'Invalid courseSlug' });
    }

    const catalog = loadAcademyCatalog();
    const course = (catalog.courses || []).find((c) => c.slug === courseSlug);
    if (!course) {
      return res.status(404).json({ error: 'Course not found' });
    }

    const existing = await prisma.certificate.findUnique({
      where: { userId_courseSlug: { userId: req.userId, courseSlug } },
    });
    if (existing) {
      return res
        .status(409)
        .json({ error: 'Certificate already issued for this course', certificate: existing });
    }

    const [lessonRows, attemptRows, user] = await Promise.all([
      prisma.lessonProgress.findMany({
        where: { userId: req.userId, courseSlug },
        select: { lessonSlug: true },
      }),
      prisma.quizAttempt.findMany({
        where: { userId: req.userId },
        select: { quizId: true, score: true },
      }),
      prisma.user.findUnique({
        where: { id: req.userId },
        select: { name: true, email: true },
      }),
    ]);

    const quizBestScores = {};
    for (const row of attemptRows) {
      quizBestScores[row.quizId] = Math.max(quizBestScores[row.quizId] ?? -1, row.score);
    }

    const quizzesById = {};
    for (const q of catalog.quizzes || []) {
      quizzesById[q.id] = q;
      if (q.slug) quizzesById[q.slug] = q;
    }

    const eligibility = checkCertificateEligibility({
      course,
      quizzesById,
      completedLessonSlugs: lessonRows.map((r) => r.lessonSlug),
      quizBestScores,
      alreadyIssued: false,
    });

    if (!eligibility.eligible) {
      return res.status(400).json({
        error: 'Course requirements are not complete yet.',
        ...eligibility,
      });
    }

    const displayName = String(
      req.body?.displayName || user?.name || user?.email?.split('@')[0] || 'Learner'
    )
      .trim()
      .slice(0, 80);

    const certificate = await prisma.certificate.create({
      data: {
        userId: req.userId,
        courseSlug,
        displayName,
        isPublic,
      },
    });
    return res.status(201).json({ certificate });
  } catch {
    return res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/academy/my-progress — list authenticated user's own progress & certificates
router.get('/my-progress', requireAuth, async (req, res) => {
  try {
    const [enrollments, lessonProgress, quizAttempts, certificates] = await Promise.all([
      prisma.enrollment.findMany({ where: { userId: req.userId } }),
      prisma.lessonProgress.findMany({ where: { userId: req.userId } }),
      prisma.quizAttempt.findMany({ where: { userId: req.userId }, orderBy: { takenAt: 'desc' } }),
      prisma.certificate.findMany({ where: { userId: req.userId } }),
    ]);
    return res.json({ enrollments, lessonProgress, quizAttempts, certificates });
  } catch {
    return res.status(500).json({ error: 'Server error' });
  }
});

export default router;
