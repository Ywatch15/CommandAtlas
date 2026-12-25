/**
 * packages/shared/roadmaps.js — Isomorphic Career Roadmaps helpers (Node + Browser).
 * Deterministic layered layout (longest-path layers + barycenter sweeps),
 * strict schema validation, item->node->roadmap progress derivation,
 * Suggested next selection, and legacy 2-track progress migration.
 */

export const ROADMAP_ITEM_TYPES = Object.freeze([
  'command',
  'task',
  'error',
  'workflow',
  'visual',
  'practice',
  'builder',
]);

export const OPTIONAL_ITEM_TYPES = new Set(['visual', 'practice', 'builder']);

export const ROADMAP_STATE_LABELS = Object.freeze({
  done: 'Done',
  progress: 'In progress',
  next: 'Suggested next',
  later: 'Later',
});

export const ROADMAP_ITEM_ROUTES = Object.freeze({
  command: { label: 'Commands', basePath: '/command' },
  task: { label: 'How-to tasks', basePath: '/how' },
  error: { label: 'Errors', basePath: '/errors' },
  workflow: { label: 'Workflows', basePath: '/workflow' },
  visual: { label: 'Visualizers', basePath: '/visualize' },
  practice: { label: 'Practice', basePath: '/practice' },
  builder: { label: 'Builders', basePath: '/build' },
});

export const ROADMAP_PROGRESS_PREFIX = 'roadmap:';

export const LAYOUT_METRICS = Object.freeze({
  NW: 208,
  NH: 72,
  COLW: 236,
  LH: 128,
  HEAD: 60,
  PADX: 56,
});

export function roadmapItemKey(nodeId, item) {
  return `${nodeId}:${item.type}:${item.ref}`;
}

export function encodeRoadmapProgressSlug(roadmapSlug) {
  return `${ROADMAP_PROGRESS_PREFIX}${roadmapSlug}`;
}

export function decodeRoadmapProgressSlug(pathSlug) {
  if (typeof pathSlug !== 'string' || !pathSlug.startsWith(ROADMAP_PROGRESS_PREFIX)) return null;
  return pathSlug.slice(ROADMAP_PROGRESS_PREFIX.length) || null;
}

export function getRoadmapItemHref(item) {
  const cfg = ROADMAP_ITEM_ROUTES[item?.type];
  if (!cfg || !item?.ref) return null;
  return `${cfg.basePath}/${item.ref}`;
}

/**
 * Deterministic layered layout:
 * a) Longest-path layer inside each milestone band
 * b) Alternating down/up barycenter sweeps to reduce crossings
 * c) Center each row horizontally with zero overlap
 */
export function computeRoadmapLayout(roadmap) {
  const { NW, NH, COLW, LH, HEAD, PADX } = LAYOUT_METRICS;
  const nodes = Array.isArray(roadmap?.nodes) ? roadmap.nodes : [];
  const milestones = Array.isArray(roadmap?.milestones) ? roadmap.milestones : [];

  if (nodes.length === 0) {
    return {
      byId: {},
      par: {},
      kids: {},
      rows: [],
      pos: {},
      bands: [],
      W: 640,
      H: 0,
      order: [],
      edges: [],
    };
  }

  const byId = {};
  const par = {};
  const kids = {};
  for (const n of nodes) {
    byId[n.id] = n;
    par[n.id] = [];
    kids[n.id] = [];
  }
  for (const n of nodes) {
    for (const r of n.requires || []) {
      if (byId[r]) {
        par[n.id].push(r);
        kids[r].push(n.id);
      }
    }
  }

  const layer = {};
  const bandsMeta = [];
  let start = 0;
  for (const m of milestones) {
    let left = nodes.filter((n) => n.milestone === m.id).map((n) => n.id);
    if (left.length === 0) continue;
    let max = start;
    let guard = 0;
    while (left.length > 0 && guard++ < 500) {
      left = left.filter((id) => {
        if (!par[id].every((p) => layer[p] !== undefined)) return true;
        layer[id] = Math.max(start, ...par[id].map((p) => layer[p] + 1));
        max = Math.max(max, layer[id]);
        return false;
      });
    }
    for (const id of left) layer[id] = start;
    bandsMeta.push({ id: m.id, title: m.title, first: start, last: max });
    start = max + 1;
  }

  // Fallback for any node whose milestone wasn't listed
  for (const n of nodes) {
    if (layer[n.id] === undefined) {
      layer[n.id] = start;
      start += 1;
    }
  }

  const nL = start;
  const rows = Array.from({ length: nL }, () => []);
  for (const n of nodes) rows[layer[n.id]].push(n.id);

  const x = {};
  const place = () => {
    for (const row of rows) {
      row.forEach((id, j) => {
        x[id] = j - (row.length - 1) / 2;
      });
    }
  };

  const edges = [];
  for (const n of nodes) {
    for (const p of par[n.id]) edges.push([p, n.id]);
  }

  const countCrossings = () => {
    let c = 0;
    for (let i = 0; i < edges.length; i += 1) {
      for (let j = i + 1; j < edges.length; j += 1) {
        const [a, b] = edges[i];
        const [e, d] = edges[j];
        if (layer[a] === layer[e] && layer[b] === layer[d] && (x[a] - x[e]) * (x[b] - x[d]) < 0) {
          c += 1;
        }
      }
    }
    return c;
  };

  const bary = (id, nb) => (nb.length > 0 ? nb.reduce((s, q) => s + x[q], 0) / nb.length : x[id]);

  place();
  let best = rows.map((r) => r.slice());
  let bestCross = countCrossings();

  for (let it = 0; it < 10; it += 1) {
    const down = it % 2 === 0;
    for (let k = 1; k < nL; k += 1) {
      const i = down ? k : nL - 1 - k;
      const key = {};
      for (const id of rows[i]) key[id] = bary(id, down ? par[id] : kids[id]);
      rows[i].sort((a, b) => key[a] - key[b] || x[a] - x[b]);
      place();
    }
    const c = countCrossings();
    if (c < bestCross) {
      bestCross = c;
      best = rows.map((r) => r.slice());
    }
  }

  best.forEach((r, i) => {
    rows[i] = r;
  });
  place();

  const maxRowLen = Math.max(...rows.map((r) => r.length), 1);
  const W = Math.max(maxRowLen * COLW + PADX * 2, 640);
  const pos = {};
  const bands = [];
  let y = 0;

  bandsMeta.forEach((b, bi) => {
    const cnt = b.last - b.first + 1;
    const h = HEAD + (cnt - 1) * LH + NH + 28;
    bands.push({
      ...b,
      top: y,
      h,
      odd: bi % 2 === 1,
      ids: nodes.filter((n) => n.milestone === b.id).map((n) => n.id),
    });
    for (let l = b.first; l <= b.last; l += 1) {
      for (const id of rows[l]) {
        pos[id] = {
          x: Math.round(W / 2 + x[id] * COLW - NW / 2),
          y: Math.round(y + HEAD + (l - b.first) * LH),
          layer: l,
          cx: x[id],
        };
      }
    }
    y += h;
  });

  return {
    byId,
    par,
    kids,
    rows,
    pos,
    bands,
    W,
    H: y,
    order: rows.flat(),
    edges,
  };
}

/**
 * Derives item -> node -> roadmap progress and chooses Suggested next.
 * Nothing is ever locked: all nodes remain accessible regardless of status.
 */
export function computeRoadmapProgress(roadmap, doneMap = {}, layoutOrder = null) {
  const nodes = Array.isArray(roadmap?.nodes) ? roadmap.nodes : [];
  const doneSet =
    doneMap instanceof Set
      ? doneMap
      : new Set(Object.keys(doneMap || {}).filter((k) => Boolean(doneMap[k])));

  const par = {};
  for (const n of nodes) par[n.id] = Array.isArray(n.requires) ? n.requires : [];
  const order =
    Array.isArray(layoutOrder) && layoutOrder.length > 0 ? layoutOrder : nodes.map((n) => n.id);

  const nodeStats = {};
  let totalItems = 0;
  let doneItems = 0;
  let doneNodes = 0;

  for (const n of nodes) {
    const items = n.items || [];
    const t = items.length;
    const d = items.filter((item) => doneSet.has(roadmapItemKey(n.id, item))).length;
    const status = t > 0 && d === t ? 'done' : d > 0 ? 'progress' : 'later';
    nodeStats[n.id] = { done: d, total: t, status };
    totalItems += t;
    doneItems += d;
    if (status === 'done') doneNodes += 1;
  }

  const suggestedNextId =
    order.find(
      (id) =>
        nodeStats[id] &&
        nodeStats[id].status !== 'done' &&
        (par[id] || []).every((p) => !nodeStats[p] || nodeStats[p].status === 'done')
    ) || null;

  const complete = nodes.length > 0 && doneNodes === nodes.length;
  const started = doneItems > 0;
  const percent = complete
    ? 100
    : totalItems > 0
      ? Math.min(99, Math.floor((doneItems / totalItems) * 100))
      : 0;

  return {
    nodes: nodeStats,
    doneNodes,
    totalNodes: nodes.length,
    doneItems,
    totalItems,
    suggestedNextId,
    complete,
    started,
    percent,
  };
}

/**
 * Validates a roadmap record against build-time rules.
 * Returns { errors, warnings }. Errors fail the build; optional link misses warn.
 */
export function validateRoadmapRecord(roadmap, refSets = {}) {
  const errors = [];
  const warnings = [];

  if (!roadmap || typeof roadmap !== 'object') {
    return { errors: [{ rule: 'roadmap-shape', message: 'Roadmap must be an object' }], warnings };
  }
  if (!roadmap.title) errors.push({ rule: 'roadmap-title', message: 'Roadmap requires title' });
  if (roadmap.comingSoon) return { errors, warnings };

  const milestones = Array.isArray(roadmap.milestones) ? roadmap.milestones : [];
  const milestoneIds = new Set(milestones.map((m) => m.id).filter(Boolean));
  if (milestoneIds.size === 0) {
    errors.push({ rule: 'roadmap-milestones', message: 'Roadmap requires at least one milestone' });
  }

  const nodes = Array.isArray(roadmap.nodes) ? roadmap.nodes : [];
  if (nodes.length < 14 || nodes.length > 24) {
    errors.push({
      rule: 'roadmap-node-count',
      message: `Roadmap must have 14-24 nodes (found ${nodes.length})`,
    });
  }

  const seenIds = new Set();
  const seenIndex = new Map();
  let startCount = 0;

  nodes.forEach((node, idx) => {
    if (!node.id) {
      errors.push({ rule: 'roadmap-node-id', message: `Node #${idx} missing id` });
      return;
    }
    if (seenIds.has(node.id)) {
      errors.push({ rule: 'roadmap-duplicate-id', message: `Duplicate node id "${node.id}"` });
    }
    seenIds.add(node.id);
    seenIndex.set(node.id, idx);

    if (!milestoneIds.has(node.milestone)) {
      errors.push({
        rule: 'roadmap-bad-milestone',
        message: `Node "${node.id}" references unknown milestone "${node.milestone}"`,
      });
    }

    const reqs = Array.isArray(node.requires) ? node.requires : [];
    if (reqs.length === 0) startCount += 1;
    for (const r of reqs) {
      if (r === node.id) {
        errors.push({
          rule: 'roadmap-cycle',
          message: `Node "${node.id}" cannot require itself`,
        });
      } else if (!seenIndex.has(r)) {
        errors.push({
          rule: 'roadmap-requires-earlier',
          message: `Node "${node.id}" requires "${r}", which does not appear earlier (cycle or unknown id)`,
        });
      }
    }

    const items = Array.isArray(node.items) ? node.items : [];
    if (items.length < 3) {
      errors.push({
        rule: 'roadmap-min-items',
        message: `Node "${node.id}" must have at least 3 items (found ${items.length})`,
      });
    }

    for (const item of items) {
      if (!ROADMAP_ITEM_TYPES.includes(item.type)) {
        errors.push({
          rule: 'roadmap-item-type',
          message: `Node "${node.id}" has invalid item type "${item.type}"`,
        });
        continue;
      }
      const pool = refSets[item.type];
      if (pool instanceof Set && pool.size > 0 && !pool.has(item.ref)) {
        if (OPTIONAL_ITEM_TYPES.has(item.type)) {
          warnings.push({
            rule: 'roadmap-optional-ref-missing',
            message: `Node "${node.id}" optional ${item.type} "${item.ref}" not found`,
          });
        } else {
          errors.push({
            rule: 'roadmap-bad-ref',
            message: `Node "${node.id}" references unknown ${item.type} "${item.ref}"`,
          });
        }
      }
    }
  });

  if (startCount === 0 || startCount > 4) {
    errors.push({
      rule: 'roadmap-start-nodes',
      message: `Roadmap must have 1-4 starting nodes (found ${startCount})`,
    });
  }

  return { errors, warnings };
}

/**
 * Best-effort migration from legacy 2-track RoleSkillTree localStorage IDs
 * into the new per-roadmap item-key map. Never drops existing keys.
 */
const LEGACY_NODE_MAP = Object.freeze({
  'git-history-dag': { slug: 'backend', nodeId: 'git-branching' },
  'stream-pipelines': { slug: 'backend', nodeId: 'pipes' },
  'docker-runtime': { slug: 'backend', nodeId: 'docker-basics' },
  'linux-perms': { slug: 'backend', nodeId: 'perms' },
  'k8s-oom': { slug: 'devops', nodeId: 'k8s-debug' },
  'ssh-access': { slug: 'backend', nodeId: 'ssh' },
});

export function migrateLegacyRoadmapProgress(legacyCompletedIds = [], roadmapsBySlug = {}) {
  const migrated = {};
  if (!Array.isArray(legacyCompletedIds)) return migrated;
  for (const oldId of legacyCompletedIds) {
    const mapping = LEGACY_NODE_MAP[oldId];
    if (!mapping) continue;
    const rm = roadmapsBySlug[mapping.slug];
    if (!rm) continue;
    const node = (rm.nodes || []).find((n) => n.id === mapping.nodeId);
    if (!node) continue;
    if (!migrated[mapping.slug]) migrated[mapping.slug] = {};
    for (const item of node.items || []) {
      migrated[mapping.slug][roadmapItemKey(node.id, item)] = 1;
    }
  }
  return migrated;
}
