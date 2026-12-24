/**
 * academy.js — Isomorphic Academy domain helpers (browser + Node).
 * Deterministic grading, progress percentages, certificate eligibility rules,
 * and strict validation helpers for sheets, courses, lessons, and quizzes.
 */

export const SHEET_ITEM_TYPES = Object.freeze([
  'command',
  'task',
  'workflow',
  'visual',
  'practice',
  'error',
]);

export const COURSE_AUDIENCES = Object.freeze(['student', 'professional', 'senior']);
export const QUIZ_TYPES = Object.freeze(['mcq', 'multi', 'predict', 'fix']);
export const ACADEMY_PROGRESS_PREFIX = 'academy:';

/**
 * Encodes an academy progress record into the existing LearningProgress pathSlug convention.
 * @param {'enrollment' | 'lesson' | 'quiz' | 'sheet'} kind
 * @param {string} key
 * @returns {string}
 */
export function encodeAcademyProgressSlug(kind, key) {
  return `${ACADEMY_PROGRESS_PREFIX}${kind}:${key}`;
}

/**
 * Decodes an academy LearningProgress pathSlug, or returns null if unrelated.
 * @param {string} pathSlug
 * @returns {{ kind: string, key: string } | null}
 */
export function decodeAcademyProgressSlug(pathSlug) {
  if (typeof pathSlug !== 'string' || !pathSlug.startsWith(ACADEMY_PROGRESS_PREFIX)) {
    return null;
  }
  const rest = pathSlug.slice(ACADEMY_PROGRESS_PREFIX.length);
  const idx = rest.indexOf(':');
  if (idx === -1) return null;
  return { kind: rest.slice(0, idx), key: rest.slice(idx + 1) };
}

/**
 * Grades a single quiz question deterministically.
 * @param {object} question
 * @param {number | number[] | null | undefined} userAnswer
 * @returns {boolean}
 */
export function isQuestionCorrect(question, userAnswer) {
  if (!question || userAnswer === null || userAnswer === undefined) return false;
  if (question.type === 'multi') {
    if (!Array.isArray(question.answer) || !Array.isArray(userAnswer)) return false;
    const expected = [...new Set(question.answer.map(Number))].sort((a, b) => a - b);
    const actual = [...new Set(userAnswer.map(Number))].sort((a, b) => a - b);
    if (expected.length !== actual.length) return false;
    return expected.every((val, idx) => val === actual[idx]);
  }
  return Number(userAnswer) === Number(question.answer);
}

/**
 * Grades an entire quiz deterministically.
 * @param {{ id: string, passMark: number, questions: Array<object> }} quiz
 * @param {Record<string, number | number[]>} answersByQuestionId
 * @returns {{ score: number, correct: number, total: number, passed: boolean, wrongIds: string[], results: Array<{ id: string, correct: boolean, commandRef: string, explain: string }> }}
 */
export function gradeQuiz(quiz, answersByQuestionId = {}) {
  const questions = Array.isArray(quiz?.questions) ? quiz.questions : [];
  const total = questions.length;
  if (total === 0) {
    return { score: 0, correct: 0, total: 0, passed: false, wrongIds: [], results: [] };
  }

  let correct = 0;
  const wrongIds = [];
  const results = questions.map((q) => {
    const ok = isQuestionCorrect(q, answersByQuestionId[q.id]);
    if (ok) correct += 1;
    else wrongIds.push(q.id);
    return {
      id: q.id,
      correct: ok,
      commandRef: q.commandRef || '',
      explain: q.explain || '',
    };
  });

  const score = Math.round((correct / total) * 100);
  const passMark = Number(quiz?.passMark ?? 70);
  return {
    score,
    correct,
    total,
    passed: score >= passMark,
    wrongIds,
    results,
  };
}

/**
 * Computes integer completion percentage clamped to [0, 100].
 * @param {number} completed
 * @param {number} total
 * @returns {number}
 */
export function computeCompletionPercent(completed, total) {
  if (!total || total <= 0) return 0;
  const clamped = Math.max(0, Math.min(completed, total));
  return Math.round((clamped / total) * 100);
}

/**
 * Computes per-section and overall progress for a sheet.
 * @param {object} sheet
 * @param {Set<string> | string[]} completedItemKeys - keys formatted as `${type}:${ref}`
 */
export function computeSheetProgress(sheet, completedItemKeys) {
  const doneSet =
    completedItemKeys instanceof Set ? completedItemKeys : new Set(completedItemKeys || []);
  let totalItems = 0;
  let completedItems = 0;

  const sections = (sheet?.sections || []).map((sec) => {
    const items = sec.items || [];
    const secTotal = items.length;
    const secDone = items.filter((item) => doneSet.has(`${item.type}:${item.ref}`)).length;
    totalItems += secTotal;
    completedItems += secDone;
    return {
      title: sec.title,
      completed: secDone,
      total: secTotal,
      percent: computeCompletionPercent(secDone, secTotal),
    };
  });

  return {
    completed: completedItems,
    total: totalItems,
    percent: computeCompletionPercent(completedItems, totalItems),
    sections,
  };
}

/**
 * Evaluates whether a course certificate may be issued (honest "Course completion" rules):
 * - All lessons completed
 * - All required module quizzes passed (score >= passMark)
 * - Not already issued for this user & course
 */
export function checkCertificateEligibility({
  course,
  quizzesById = {},
  completedLessonSlugs = [],
  quizBestScores = {},
  alreadyIssued = false,
}) {
  if (alreadyIssued) {
    return { eligible: false, reason: 'already_issued', missingLessons: [], missingQuizzes: [] };
  }

  const doneLessons = new Set(completedLessonSlugs);
  const allLessons = (course?.modules || []).flatMap((m) => m.lessons || []);
  const missingLessons = allLessons.filter((slug) => !doneLessons.has(slug));

  const requiredQuizIds = [...new Set((course?.requiredQuizzes || []).filter(Boolean))];
  const missingQuizzes = requiredQuizIds.filter((qId) => {
    const quiz = quizzesById[qId];
    const passMark = Number(quiz?.passMark ?? 70);
    const best = Number(quizBestScores[qId] ?? -1);
    return best < passMark;
  });

  if (missingLessons.length > 0) {
    return {
      eligible: false,
      reason: 'incomplete_lessons',
      missingLessons,
      missingQuizzes,
    };
  }
  if (missingQuizzes.length > 0) {
    return {
      eligible: false,
      reason: 'unpassed_quizzes',
      missingLessons,
      missingQuizzes,
    };
  }

  return { eligible: true, reason: 'ok', missingLessons: [], missingQuizzes: [] };
}

/**
 * Validates a sheet record against known content slugs.
 * @returns {Array<{ rule: string, message: string }>}
 */
export function validateSheetRecord(sheet, refSets = {}) {
  const errors = [];
  if (!sheet || typeof sheet !== 'object') {
    return [{ rule: 'sheet-shape', message: 'Sheet front matter must be an object' }];
  }
  if (!sheet.title) errors.push({ rule: 'sheet-title', message: 'Sheet requires title' });
  if (!sheet.description) {
    errors.push({ rule: 'sheet-description', message: 'Sheet requires description' });
  }
  if (!Array.isArray(sheet.sections) || sheet.sections.length === 0) {
    errors.push({ rule: 'sheet-sections', message: 'Sheet requires at least one section' });
    return errors;
  }

  for (const sec of sheet.sections) {
    if (!sec.title) errors.push({ rule: 'sheet-section-title', message: 'Section missing title' });
    if (!Array.isArray(sec.items) || sec.items.length === 0) {
      errors.push({
        rule: 'sheet-section-items',
        message: `Section "${sec.title || '?'}" requires items`,
      });
      continue;
    }
    for (const item of sec.items) {
      if (!SHEET_ITEM_TYPES.includes(item.type)) {
        errors.push({
          rule: 'sheet-item-type',
          message: `Invalid item type "${item.type}" for ref "${item.ref}"`,
        });
        continue;
      }
      const pool = refSets[item.type];
      if (pool instanceof Set && pool.size > 0 && !pool.has(item.ref)) {
        errors.push({
          rule: 'sheet-bad-ref',
          message: `Unknown ${item.type} reference "${item.ref}"`,
        });
      }
    }
  }
  return errors;
}

/**
 * Validates a quiz record (6-15 questions, answer in range, >=3 options, non-empty explain, valid commandRef).
 * @returns {Array<{ rule: string, message: string }>}
 */
export function validateQuizRecord(quiz, commandSlugs = new Set()) {
  const errors = [];
  if (!quiz || typeof quiz !== 'object') {
    return [{ rule: 'quiz-shape', message: 'Quiz front matter must be an object' }];
  }
  if (!quiz.title) errors.push({ rule: 'quiz-title', message: 'Quiz requires title' });
  const passMark = Number(quiz.passMark);
  if (!Number.isFinite(passMark) || passMark <= 0 || passMark > 100) {
    errors.push({ rule: 'quiz-passmark', message: 'passMark must be between 1 and 100' });
  }
  const questions = quiz.questions;
  if (!Array.isArray(questions) || questions.length < 6 || questions.length > 15) {
    errors.push({
      rule: 'quiz-question-count',
      message: `Quiz must have 6-15 questions (found ${Array.isArray(questions) ? questions.length : 0})`,
    });
    return errors;
  }

  const seenIds = new Set();
  for (const q of questions) {
    if (!q.id || seenIds.has(q.id)) {
      errors.push({
        rule: 'quiz-question-id',
        message: `Duplicate or missing question id "${q.id}"`,
      });
    }
    seenIds.add(q.id);

    if (!QUIZ_TYPES.includes(q.type)) {
      errors.push({ rule: 'quiz-question-type', message: `Invalid question type "${q.type}"` });
    }
    if (!q.prompt || typeof q.prompt !== 'string') {
      errors.push({ rule: 'quiz-prompt', message: `Question "${q.id}" missing prompt` });
    }
    if (!Array.isArray(q.options) || q.options.length < 3) {
      errors.push({
        rule: 'quiz-options',
        message: `Question "${q.id}" must have at least 3 options`,
      });
    } else if (q.type === 'multi') {
      if (
        !Array.isArray(q.answer) ||
        q.answer.length === 0 ||
        q.answer.some((idx) => !Number.isInteger(idx) || idx < 0 || idx >= q.options.length)
      ) {
        errors.push({
          rule: 'quiz-answer-range',
          message: `Question "${q.id}" has out-of-range multi answer index`,
        });
      }
    } else if (!Number.isInteger(q.answer) || q.answer < 0 || q.answer >= q.options.length) {
      errors.push({
        rule: 'quiz-answer-range',
        message: `Question "${q.id}" answer index ${q.answer} is out of range`,
      });
    }

    if (!q.explain || typeof q.explain !== 'string' || q.explain.trim().length === 0) {
      errors.push({
        rule: 'quiz-explain',
        message: `Question "${q.id}" requires non-empty explain`,
      });
    }
    if (commandSlugs instanceof Set && commandSlugs.size > 0 && !commandSlugs.has(q.commandRef)) {
      errors.push({
        rule: 'quiz-command-ref',
        message: `Question "${q.id}" references unknown command "${q.commandRef}"`,
      });
    }
  }
  return errors;
}

/**
 * Validates a course and its lessons (checks required sections, item refs, quiz refs, orphan lessons).
 */
export function validateCourseBundle(
  course,
  lessonsBySlug = {},
  refSets = {},
  quizIds = new Set()
) {
  const errors = [];
  if (!course?.title) errors.push({ rule: 'course-title', message: 'Course requires title' });
  if (!COURSE_AUDIENCES.includes(course?.audience)) {
    errors.push({
      rule: 'course-audience',
      message: `Course audience must be one of: ${COURSE_AUDIENCES.join(', ')}`,
    });
  }
  if (!Array.isArray(course?.modules) || course.modules.length === 0) {
    errors.push({ rule: 'course-modules', message: 'Course requires at least one module' });
    return errors;
  }

  const referencedLessons = new Set();
  for (const mod of course.modules) {
    if (!mod.title) errors.push({ rule: 'course-module-title', message: 'Module missing title' });
    for (const lessonSlug of mod.lessons || []) {
      referencedLessons.add(lessonSlug);
      const lesson = lessonsBySlug[lessonSlug];
      if (!lesson) {
        errors.push({
          rule: 'course-missing-lesson',
          message: `Module "${mod.title}" references missing lesson "${lessonSlug}"`,
        });
        continue;
      }
      if (!lesson.title) {
        errors.push({ rule: 'lesson-title', message: `Lesson "${lessonSlug}" missing title` });
      }
      const body = String(lesson.body || '');
      for (const heading of ['## Why it matters', '## Lesson notes', '## Recap']) {
        if (!body.includes(heading)) {
          errors.push({
            rule: 'lesson-section',
            message: `Lesson "${lessonSlug}" missing required section "${heading}"`,
          });
        }
      }
      for (const item of lesson.items || []) {
        const pool = refSets[item.type];
        if (pool instanceof Set && pool.size > 0 && !pool.has(item.ref)) {
          errors.push({
            rule: 'lesson-bad-ref',
            message: `Lesson "${lessonSlug}" references unknown ${item.type} "${item.ref}"`,
          });
        }
      }
      if (lesson.quiz && quizIds instanceof Set && quizIds.size > 0 && !quizIds.has(lesson.quiz)) {
        errors.push({
          rule: 'lesson-bad-quiz',
          message: `Lesson "${lessonSlug}" references unknown quiz "${lesson.quiz}"`,
        });
      }
    }
  }

  for (const slug of Object.keys(lessonsBySlug)) {
    if (!referencedLessons.has(slug)) {
      errors.push({
        rule: 'course-orphan-lesson',
        message: `Lesson "${slug}" exists on disk but is not listed in any module`,
      });
    }
  }

  return errors;
}
