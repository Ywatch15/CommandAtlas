'use client';

import { db } from '../db/index.js';
import { encodeAcademyProgressSlug } from '@commandatlas/shared/academy.js';

const META_KEY_PREFIX = 'academy_';

async function readMeta(key, fallback) {
  if (typeof window === 'undefined') return fallback;
  try {
    const row = await db.meta.get(`${META_KEY_PREFIX}${key}`);
    return row ? row.value : fallback;
  } catch {
    return fallback;
  }
}

async function writeMeta(key, value) {
  if (typeof window === 'undefined') return;
  try {
    await db.meta.put({ key: `${META_KEY_PREFIX}${key}`, value });
  } catch {
    // ignore storage failure in restricted environments
  }
}

export async function getSheetDoneSet(sheetSlug) {
  const list = await readMeta(`sheet:${sheetSlug}`, []);
  return new Set(Array.isArray(list) ? list : []);
}

export async function toggleSheetItem(sheetSlug, itemKey) {
  const set = await getSheetDoneSet(sheetSlug);
  if (set.has(itemKey)) set.delete(itemKey);
  else set.add(itemKey);
  const next = [...set];
  await writeMeta(`sheet:${sheetSlug}`, next);
  await db.progressLocal
    .put({
      key: encodeAcademyProgressSlug('sheet', sheetSlug),
      pathSlug: encodeAcademyProgressSlug('sheet', sheetSlug),
      stepIndex: next.length,
      pendingSync: true,
    })
    .catch(() => {});
  return set;
}

export async function getCourseCompletedLessons(courseSlug) {
  const list = await readMeta(`course_lessons:${courseSlug}`, []);
  return new Set(Array.isArray(list) ? list : []);
}

export async function setCourseLessonDone(courseSlug, lessonSlug, done = true) {
  const set = await getCourseCompletedLessons(courseSlug);
  if (done) set.add(lessonSlug);
  else set.delete(lessonSlug);
  const next = [...set];
  await writeMeta(`course_lessons:${courseSlug}`, next);
  await writeMeta('last_activity', { courseSlug, lessonSlug, at: Date.now() });
  await db.progressLocal
    .put({
      key: encodeAcademyProgressSlug('lesson', `${courseSlug}/${lessonSlug}`),
      pathSlug: encodeAcademyProgressSlug('lesson', `${courseSlug}/${lessonSlug}`),
      stepIndex: done ? 1 : 0,
      pendingSync: true,
    })
    .catch(() => {});
  return set;
}

export async function recordLocalQuizScore(quizId, score) {
  const scores = await readMeta('quiz_scores', {});
  const best = Math.max(Number(scores[quizId] ?? -1), Number(score));
  const next = { ...scores, [quizId]: best };
  await writeMeta('quiz_scores', next);
  await db.progressLocal
    .put({
      key: encodeAcademyProgressSlug('quiz', quizId),
      pathSlug: encodeAcademyProgressSlug('quiz', quizId),
      stepIndex: best,
      pendingSync: true,
    })
    .catch(() => {});
  return next;
}

export async function getLocalQuizScores() {
  return readMeta('quiz_scores', {});
}

export async function getLastAcademyActivity() {
  return readMeta('last_activity', null);
}
