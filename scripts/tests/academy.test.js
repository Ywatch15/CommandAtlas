import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  checkCertificateEligibility,
  computeCompletionPercent,
  computeSheetProgress,
  decodeAcademyProgressSlug,
  encodeAcademyProgressSlug,
  gradeQuiz,
  validateCourseBundle,
  validateQuizRecord,
  validateSheetRecord,
} from '../../packages/shared/academy.js';

const ROOT = process.cwd();

test('quiz grading handles mcq, multi, predict, fix deterministically', () => {
  const quiz = {
    id: 'git/test',
    passMark: 75,
    questions: [
      {
        id: 'q1',
        type: 'mcq',
        options: ['a', 'b', 'c'],
        answer: 0,
        explain: 'ok',
        commandRef: 'git-add',
      },
      {
        id: 'q2',
        type: 'multi',
        options: ['a', 'b', 'c'],
        answer: [0, 2],
        explain: 'ok',
        commandRef: 'git-commit',
      },
      {
        id: 'q3',
        type: 'predict',
        options: ['a', 'b', 'c'],
        answer: 1,
        explain: 'ok',
        commandRef: 'git-diff',
      },
      {
        id: 'q4',
        type: 'fix',
        options: ['a', 'b', 'c'],
        answer: 2,
        explain: 'ok',
        commandRef: 'git-config',
      },
    ],
  };

  const pass = gradeQuiz(quiz, { q1: 0, q2: [2, 0], q3: 1, q4: 0 });
  assert.equal(pass.correct, 3);
  assert.equal(pass.score, 75);
  assert.equal(pass.passed, true);
  assert.deepEqual(pass.wrongIds, ['q4']);

  const fail = gradeQuiz(quiz, { q1: 0, q2: [0], q3: 0, q4: 0 });
  assert.equal(fail.score, 25);
  assert.equal(fail.passed, false);
  assert.equal(fail.wrongIds.length, 3);
});

test('progress percentage and sheet section progress compute accurately', () => {
  assert.equal(computeCompletionPercent(0, 0), 0);
  assert.equal(computeCompletionPercent(1, 4), 25);
  assert.equal(computeCompletionPercent(5, 4), 100);

  const sheet = {
    sections: [
      {
        title: 'A',
        items: [
          { type: 'command', ref: 'git-init' },
          { type: 'command', ref: 'git-add' },
        ],
      },
      { title: 'B', items: [{ type: 'workflow', ref: 'feature-branch-workflow' }] },
    ],
  };
  const prog = computeSheetProgress(sheet, [
    'command:git-init',
    'workflow:feature-branch-workflow',
  ]);
  assert.equal(prog.completed, 2);
  assert.equal(prog.total, 3);
  assert.equal(prog.percent, 67);
  assert.equal(prog.sections[0].percent, 50);
  assert.equal(prog.sections[1].percent, 100);
});

test('academy progress slug encodes and decodes cleanly for existing sync path', () => {
  const encoded = encodeAcademyProgressSlug('lesson', 'git-fundamentals/setup-and-first-commit');
  assert.equal(encoded, 'academy:lesson:git-fundamentals/setup-and-first-commit');
  assert.deepEqual(decodeAcademyProgressSlug(encoded), {
    kind: 'lesson',
    key: 'git-fundamentals/setup-and-first-commit',
  });
  assert.equal(decodeAcademyProgressSlug('other:foo'), null);
});

test('certificate eligibility blocks early issuance and duplicate issuance', () => {
  const course = {
    slug: 'git-fundamentals',
    modules: [{ title: 'M1', lessons: ['l1', 'l2'] }],
    requiredQuizzes: ['q1'],
  };
  const quizzesById = { q1: { passMark: 70 } };

  const incomplete = checkCertificateEligibility({
    course,
    quizzesById,
    completedLessonSlugs: ['l1'],
    quizBestScores: { q1: 100 },
  });
  assert.equal(incomplete.eligible, false);
  assert.equal(incomplete.reason, 'incomplete_lessons');

  const unpassed = checkCertificateEligibility({
    course,
    quizzesById,
    completedLessonSlugs: ['l1', 'l2'],
    quizBestScores: { q1: 50 },
  });
  assert.equal(unpassed.eligible, false);
  assert.equal(unpassed.reason, 'unpassed_quizzes');

  const dup = checkCertificateEligibility({
    course,
    quizzesById,
    completedLessonSlugs: ['l1', 'l2'],
    quizBestScores: { q1: 90 },
    alreadyIssued: true,
  });
  assert.equal(dup.eligible, false);
  assert.equal(dup.reason, 'already_issued');

  const ok = checkCertificateEligibility({
    course,
    quizzesById,
    completedLessonSlugs: ['l1', 'l2'],
    quizBestScores: { q1: 80 },
  });
  assert.equal(ok.eligible, true);
});

test('validators catch bad ref, bad answer index, and orphan lesson', () => {
  const sheetErrors = validateSheetRecord(
    {
      title: 'S',
      description: 'D',
      sections: [{ title: 'Sec', items: [{ type: 'command', ref: 'does-not-exist' }] }],
    },
    { command: new Set(['git-init']) }
  );
  assert.ok(sheetErrors.some((e) => e.rule === 'sheet-bad-ref'));

  const quizErrors = validateQuizRecord(
    {
      title: 'Q',
      passMark: 70,
      questions: Array.from({ length: 6 }, (_, i) => ({
        id: `q${i}`,
        type: 'mcq',
        prompt: 'p',
        options: ['a', 'b', 'c'],
        answer: i === 0 ? 9 : 0,
        explain: 'ex',
        commandRef: 'git-init',
      })),
    },
    new Set(['git-init'])
  );
  assert.ok(quizErrors.some((e) => e.rule === 'quiz-answer-range'));

  const courseErrors = validateCourseBundle(
    {
      title: 'C',
      audience: 'student',
      modules: [{ title: 'M1', lessons: ['l1'] }],
    },
    {
      l1: { title: 'L1', body: '## Why it matters\n## Lesson notes\n## Recap', items: [] },
      orphan: { title: 'O', body: '## Why it matters\n## Lesson notes\n## Recap', items: [] },
    }
  );
  assert.ok(courseErrors.some((e) => e.rule === 'course-orphan-lesson'));
});

test('certificate verification route scopes public output and defaults to noindex', () => {
  const routeSrc = fs.readFileSync(path.join(ROOT, 'apps/server/routes/academy.js'), 'utf8');
  assert.match(
    routeSrc,
    /select:\s*\{\s*id:\s*true,\s*courseSlug:\s*true,\s*displayName:\s*true,\s*issuedAt:\s*true,\s*isPublic:\s*true/
  );
  assert.match(routeSrc, /where:\s*\{\s*userId:\s*req\.userId,\s*courseSlug\s*\}/);

  const pageSrc = fs.readFileSync(
    path.join(ROOT, 'apps/web/app/(app)/certificate/[id]/page.jsx'),
    'utf8'
  );
  assert.match(pageSrc, /index:\s*false/);
});
