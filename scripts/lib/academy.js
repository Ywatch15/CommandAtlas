/**
 * scripts/lib/academy.js — Build-time loader & validator for Academy sheets, courses, lessons, and quizzes.
 */

import fs from 'node:fs';
import path from 'node:path';
import { parse as parseYaml } from 'yaml';
import {
  validateCourseBundle,
  validateQuizRecord,
  validateSheetRecord,
} from '../../packages/shared/academy.js';

function parseFrontmatter(raw) {
  const normalized = raw.replace(/\r\n/g, '\n');
  if (!normalized.startsWith('---\n')) {
    return { data: {}, content: normalized };
  }
  const endIdx = normalized.indexOf('\n---', 4);
  if (endIdx === -1) {
    return { data: {}, content: normalized };
  }
  const yamlText = normalized.slice(4, endIdx);
  const after = normalized.slice(endIdx + 4);
  const content = after.startsWith('\n') ? after.slice(1) : after;
  const data = parseYaml(yamlText) || {};
  return { data, content };
}

function listMdFiles(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((f) => f.endsWith('.md'))
    .sort();
}

function collectRefSets(records = [], visuals = []) {
  const refSets = {
    command: new Set(),
    task: new Set(),
    workflow: new Set(),
    error: new Set(),
    visual: new Set((visuals || []).map((v) => v.slug).filter(Boolean)),
    practice: new Set(),
  };

  for (const rec of records) {
    if (rec.type === 'command') refSets.command.add(rec.slug);
    else if (rec.type === 'task') refSets.task.add(rec.slug);
    else if (rec.type === 'workflow') refSets.workflow.add(rec.slug);
    else if (rec.type === 'error') refSets.error.add(rec.slug);
  }
  return refSets;
}

export function validateAndBuildAcademy(contentDir, records = [], visuals = []) {
  const failures = [];
  const refSets = collectRefSets(records, visuals);

  // 1. Quizzes
  const quizzes = [];
  const quizzesDir = path.join(contentDir, 'quizzes');
  const quizIds = new Set();
  if (fs.existsSync(quizzesDir)) {
    for (const group of fs.readdirSync(quizzesDir).sort()) {
      const groupDir = path.join(quizzesDir, group);
      if (!fs.statSync(groupDir).isDirectory()) continue;
      for (const file of listMdFiles(groupDir)) {
        const filePath = path.join(groupDir, file);
        const slug = file.replace(/\.md$/, '');
        const { data } = parseFrontmatter(fs.readFileSync(filePath, 'utf8'));
        const id = `${group}/${slug}`;
        const quiz = { id, slug, group, ...data };
        const errs = validateQuizRecord(quiz, refSets.command);
        for (const e of errs) failures.push({ file: path.relative(contentDir, filePath), ...e });
        quizzes.push(quiz);
        quizIds.add(id);
        quizIds.add(slug);
      }
    }
  }

  // 2. Sheets
  const sheets = [];
  const sheetsDir = path.join(contentDir, 'sheets');
  for (const file of listMdFiles(sheetsDir)) {
    const filePath = path.join(sheetsDir, file);
    const slug = file.replace(/\.md$/, '');
    const { data, content } = parseFrontmatter(fs.readFileSync(filePath, 'utf8'));
    const sheet = { slug, ...data, body: content.trim() };
    const errs = validateSheetRecord(sheet, refSets);
    for (const e of errs) failures.push({ file: path.relative(contentDir, filePath), ...e });
    sheets.push(sheet);
  }

  // 3. Courses & Lessons
  const courses = [];
  const coursesDir = path.join(contentDir, 'courses');
  if (fs.existsSync(coursesDir)) {
    for (const courseSlug of fs.readdirSync(coursesDir).sort()) {
      const courseDir = path.join(coursesDir, courseSlug);
      if (!fs.statSync(courseDir).isDirectory()) continue;
      const indexPath = path.join(courseDir, 'index.md');
      if (!fs.existsSync(indexPath)) {
        failures.push({
          file: path.relative(contentDir, courseDir),
          rule: 'course-index-missing',
          message: `Course "${courseSlug}" is missing index.md`,
        });
        continue;
      }

      const { data: courseData, content: courseBody } = parseFrontmatter(
        fs.readFileSync(indexPath, 'utf8')
      );
      const lessonsDir = path.join(courseDir, 'lessons');
      const lessonsBySlug = {};
      for (const lFile of listMdFiles(lessonsDir)) {
        const lPath = path.join(lessonsDir, lFile);
        const lSlug = lFile.replace(/\.md$/, '');
        const { data: lData, content: lBody } = parseFrontmatter(fs.readFileSync(lPath, 'utf8'));
        lessonsBySlug[lSlug] = { slug: lSlug, ...lData, body: lBody.trim() };
      }

      const errs = validateCourseBundle(courseData, lessonsBySlug, refSets, quizIds);
      for (const e of errs) failures.push({ file: path.relative(contentDir, indexPath), ...e });

      const requiredQuizzes = [
        ...new Set(
          Object.values(lessonsBySlug)
            .map((l) => l.quiz)
            .filter(Boolean)
        ),
      ];

      courses.push({
        slug: courseSlug,
        ...courseData,
        body: courseBody.trim(),
        requiredQuizzes,
        lessons: lessonsBySlug,
      });
    }
  }

  return {
    failures,
    data: {
      sheets,
      courses,
      quizzes,
      stats: {
        sheets: sheets.length,
        courses: courses.length,
        lessons: courses.reduce((sum, c) => sum + Object.keys(c.lessons || {}).length, 0),
        quizzes: quizzes.length,
      },
    },
  };
}
