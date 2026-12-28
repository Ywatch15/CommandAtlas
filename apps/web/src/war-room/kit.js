// Shared helpers for building scenario state. Pure JS, JSON-serialisable output only.

const DEFAULT_MT = 'Mar 14 08:02';

/**
 * Build a mock filesystem map: absolute path -> entry.
 * entry = { t: 'd'|'f', c?: content, m: '0644', o: owner, g: group, s?: size override (bytes), imm?: bool, mt?: string }
 * Spec values: a string (file content) or an object { c, m, o, g, s, imm, dir, mt }.
 */
export function buildFs(entries, owner = 'sre') {
  const fs = { '/': { t: 'd', m: '0755', o: 'root', g: 'root', mt: DEFAULT_MT } };
  const ensureDir = (p) => {
    if (fs[p]) return;
    const parent = p.slice(0, p.lastIndexOf('/')) || '/';
    ensureDir(parent);
    fs[p] = { t: 'd', m: '0755', o: 'root', g: 'root', mt: DEFAULT_MT };
  };
  const list = Object.entries(entries);
  const dirs = list.filter(([, spec]) => spec && typeof spec === 'object' && spec.dir);
  const files = list.filter(([, spec]) => !(spec && typeof spec === 'object' && spec.dir));
  for (const [path, spec] of dirs) {
    const parent = path.slice(0, path.lastIndexOf('/')) || '/';
    ensureDir(parent);
    fs[path] = {
      t: 'd',
      m: spec.m || '0755',
      o: spec.o || 'root',
      g: spec.g || spec.o || 'root',
      mt: spec.mt || DEFAULT_MT,
    };
  }
  for (const [path, spec] of files) {
    const parent = path.slice(0, path.lastIndexOf('/')) || '/';
    ensureDir(parent);
    const obj = typeof spec === 'string' ? { c: spec } : spec;
    const entry = {
      t: 'f',
      c: obj.c || '',
      m: obj.m || '0644',
      o: obj.o || owner,
      g: obj.g || obj.o || owner,
      mt: obj.mt || DEFAULT_MT,
    };
    if (obj.s !== undefined) entry.s = obj.s;
    if (obj.imm) entry.imm = true;
    fs[path] = entry;
  }
  return fs;
}

export function humanBytes(n) {
  const units = ['B', 'K', 'M', 'G', 'T'];
  let v = n;
  let i = 0;
  while (v >= 1024 && i < units.length - 1) {
    v /= 1024;
    i += 1;
  }
  if (i === 0) return String(Math.round(v));
  return (v >= 10 ? Math.round(v) : Math.round(v * 10) / 10) + units[i];
}

export function humanMB(mb) {
  if (mb >= 1024) {
    const g = mb / 1024;
    return (g >= 10 ? Math.round(g) : Math.round(g * 10) / 10) + 'G';
  }
  if (mb >= 1) return Math.round(mb) + 'M';
  return Math.max(4, Math.round(mb * 1024)) + 'K';
}

export function pad(n, w = 2) {
  return String(n).padStart(w, '0');
}
