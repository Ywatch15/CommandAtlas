// Validates every command / error / task / workflow / visual reference of a blueprint
// against the CommandAtlas JSON export snapshot (see data/commandatlasExport.js).
//
// The Audit tab and the header "N/M slugs verified" pill are driven entirely by this module.
// Unverified slugs are listed in the Audit tab and are NEVER rendered as links.

import { COMMANDATLAS_EXPORT } from './data/commandatlasExport';

// Flip to true only on a deployment where the content routes below really exist.
// The Lab never links to /sandboxes/* (the export has zero sandboxes).
export const ENABLE_REF_LINKS = true;

export const REF_TYPES = {
  command: { label: 'Commands', field: 'commands', route: '/command/' },
  error: { label: 'Errors', field: 'errors', route: '/errors/' },
  task: { label: 'Tasks', field: 'tasks', route: '/how/' },
  workflow: { label: 'Workflows', field: 'workflows', route: '/workflow/' },
  visual: { label: 'Visualizers', field: 'visuals', route: null },
};

export const SANDBOX_COUNT = COMMANDATLAS_EXPORT.sandboxes.length;
export const EXPORT_TIMESTAMP = COMMANDATLAS_EXPORT.exportedAt;
export const VERIFIED_VISUALIZERS = COMMANDATLAS_EXPORT.visuals.slice();

const SETS = {};
for (const [type, meta] of Object.entries(REF_TYPES)) {
  SETS[type] = new Set(COMMANDATLAS_EXPORT[meta.field] || []);
}

export function isVerified(type, slug) {
  return !!SETS[type] && SETS[type].has(slug);
}

export function getRefHref(type, slug) {
  const meta = REF_TYPES[type];
  if (!ENABLE_REF_LINKS || !meta || !meta.route || !isVerified(type, slug)) return null;
  return `${meta.route}${slug}`;
}

// Flat list of every reference in a blueprint, with a human readable "where".
export function collectRefs(design) {
  const refs = [];
  const add = (type, slug, where) => {
    if (slug) refs.push({ type, slug, where });
  };
  add('visual', design.visualizerKey, 'visualizerKey');
  for (const n of design.nodes || []) {
    (n.commandRefs || []).forEach((s) => add('command', s, `node:${n.label}`));
    (n.errorRefs || []).forEach((s) => add('error', s, `node:${n.label}`));
    (n.taskRefs || []).forEach((s) => add('task', s, `node:${n.label}`));
    (n.workflowRefs || []).forEach((s) => add('workflow', s, `node:${n.label}`));
    (n.visualRefs || []).forEach((s) => add('visual', s, `node:${n.label}`));
  }
  for (const s of design.buildSteps || []) {
    add('command', s.commandRef, `build:${s.stage}`);
  }
  for (const p of design.failurePresets || []) {
    add('command', p.mitigationCmdRef, `failure:${p.label}`);
    add('error', p.errorRef, `failure:${p.label}`);
  }
  for (const q of design.quiz || []) {
    add('command', q.commandRef, `quiz:${q.id}`);
  }
  return refs;
}

// Unique (type, slug) audit for one blueprint.
export function auditDesign(design) {
  const map = new Map();
  for (const r of collectRefs(design)) {
    const key = `${r.type}:${r.slug}`;
    if (!map.has(key)) {
      map.set(key, { type: r.type, slug: r.slug, verified: isVerified(r.type, r.slug), where: [] });
    }
    const entry = map.get(key);
    if (!entry.where.includes(r.where)) entry.where.push(r.where);
  }
  const items = Array.from(map.values()).sort(
    (a, b) => a.type.localeCompare(b.type) || a.slug.localeCompare(b.slug)
  );
  const byType = {};
  for (const type of Object.keys(REF_TYPES)) {
    const subset = items.filter((i) => i.type === type);
    byType[type] = {
      total: subset.length,
      verified: subset.filter((i) => i.verified).length,
    };
  }
  const verified = items.filter((i) => i.verified).length;
  return {
    designId: design.id,
    total: items.length,
    verified,
    unverified: items.length - verified,
    items,
    byType,
    unverifiedItems: items.filter((i) => !i.verified),
  };
}

// Unique across a list of blueprints (used for the header counter).
export function auditDesigns(designs) {
  const map = new Map();
  for (const d of designs) {
    for (const r of collectRefs(d)) {
      const key = `${r.type}:${r.slug}`;
      if (!map.has(key))
        map.set(key, { type: r.type, slug: r.slug, verified: isVerified(r.type, r.slug) });
    }
  }
  const items = Array.from(map.values());
  const verified = items.filter((i) => i.verified).length;
  return { total: items.length, verified, unverified: items.length - verified };
}

// Convenience for the Batch 2 contract (#11-#20).
export function auditBatch2(designs) {
  return auditDesigns(designs.filter((d) => d.number >= 11 && d.number <= 20));
}
