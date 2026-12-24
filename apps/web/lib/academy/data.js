import fs from 'node:fs';
import path from 'node:path';

let cached = null;

export function loadAcademyData() {
  if (cached && process.env.NODE_ENV === 'production') return cached;
  const candidates = [
    path.resolve(process.cwd(), '../../generated/academy.json'),
    path.resolve(process.cwd(), 'generated/academy.json'),
  ];
  for (const filePath of candidates) {
    if (fs.existsSync(filePath)) {
      try {
        cached = JSON.parse(fs.readFileSync(filePath, 'utf8'));
        return cached;
      } catch {
        break;
      }
    }
  }
  return {
    sheets: [],
    courses: [],
    quizzes: [],
    stats: { sheets: 0, courses: 0, lessons: 0, quizzes: 0 },
  };
}

export function getCourseBySlug(slug) {
  const data = loadAcademyData();
  return (data.courses || []).find((c) => c.slug === slug) || null;
}

export function getSheetBySlug(slug) {
  const data = loadAcademyData();
  return (data.sheets || []).find((s) => s.slug === slug) || null;
}

export function getQuizById(id) {
  const data = loadAcademyData();
  const decoded = decodeURIComponent(id || '');
  return (data.quizzes || []).find((q) => q.id === decoded || q.slug === decoded) || null;
}
