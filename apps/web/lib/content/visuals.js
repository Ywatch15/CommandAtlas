import fs from 'node:fs';
import path from 'node:path';

function findVisualsJson() {
  const candidates = [
    path.resolve(process.cwd(), 'public/visuals/all.json'),
    path.resolve(process.cwd(), '../../generated/visuals/all.json'),
    path.resolve(process.cwd(), 'generated/visuals/all.json'),
  ];
  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }
  return null;
}

export function getAllVisualScenarios() {
  const filePath = findVisualsJson();
  if (!filePath) return [];
  try {
    const data = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    return Array.isArray(data.scenarios) ? data.scenarios : [];
  } catch {
    return [];
  }
}

export function getVisualScenarioById(id) {
  return getAllVisualScenarios().find((s) => s.id === id) || null;
}

export function getVisualScenariosForCommand(commandSlug) {
  return getAllVisualScenarios().filter(
    (s) => Array.isArray(s.commands) && s.commands.includes(commandSlug)
  );
}
