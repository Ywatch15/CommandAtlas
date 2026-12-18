/**
 * Pure deterministic Mastery Atlas math, seeded force layout, streak+freeze, and badge rules.
 * Local-first, offline, no AI.
 */

import { MASTERY_WEIGHTS, STREAK_FREEZE_PERIOD_DAYS } from './constants.js';
import { addLocalDays, toLocalDateKey } from './sm2.js';

function createSeededRng(seed = 20261218) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function countPatternMatches(text, regex) {
  if (!text) return 0;
  const matches = String(text).match(regex);
  return matches ? matches.length : 0;
}

/**
 * Builds topic graph (cross-topic relatedCommands edges) and computes
 * deterministic seeded Fruchterman-Reingold layout coordinates.
 */
export function computeTopicGraphAndLayout(records = [], options = {}) {
  const width = options.width || 840;
  const height = options.height || 540;
  const padding = options.padding || 68;
  const iterations = options.iterations || 140;

  const categories = records
    .filter((r) => r.type === 'category')
    .sort((a, b) => a.slug.localeCompare(b.slug));

  const nodeMap = new Map();
  for (const cat of categories) {
    nodeMap.set(cat.slug, {
      slug: cat.slug,
      name: cat.frontmatter?.name || cat.slug,
      description: cat.frontmatter?.description || '',
      totals: {
        commands: 0,
        tasks: 0,
        workflows: 0,
        errors: 0,
        practice: 0,
        interview: 0,
      },
      firstBeginnerCommand: null,
      practiceCommandSlug: null,
    });
  }

  const cmdToTopic = new Map();
  const commands = records
    .filter((r) => r.type === 'command')
    .sort((a, b) => a.slug.localeCompare(b.slug));

  for (const cmd of commands) {
    const topic = (cmd.frontmatter?.category || cmd.category || '').split('/')[0];
    cmdToTopic.set(cmd.slug, topic);
    const node = nodeMap.get(topic);
    if (!node) continue;

    node.totals.commands += 1;
    const practiceCount = countPatternMatches(cmd.body, /^\*\*Problem\b/gm);
    const iqCount = countPatternMatches(cmd.body, /^###\s+Q\d+/gm);
    node.totals.practice += practiceCount;
    node.totals.interview += iqCount;

    if (!node.firstBeginnerCommand && cmd.frontmatter?.difficulty === 'beginner') {
      node.firstBeginnerCommand = cmd.slug;
    }
    if (!node.practiceCommandSlug && practiceCount > 0) {
      node.practiceCommandSlug = cmd.slug;
    }
  }

  for (const r of records) {
    if (r.type === 'task') {
      const topic = (r.frontmatter?.category || r.category || '').split('/')[0];
      const node = nodeMap.get(topic);
      if (node) node.totals.tasks += 1;
    } else if (r.type === 'workflow') {
      const topic = (r.frontmatter?.category || r.category || '').split('/')[0];
      const node = nodeMap.get(topic);
      if (node) node.totals.workflows += 1;
    } else if (r.type === 'error') {
      const topic = (r.frontmatter?.category || r.category || '').split('/')[0];
      const node = nodeMap.get(topic);
      if (node) node.totals.errors += 1;
    }
  }

  const edgeWeights = new Map();
  for (const cmd of commands) {
    const srcTopic = cmdToTopic.get(cmd.slug);
    if (!srcTopic || !nodeMap.has(srcTopic)) continue;
    for (const rel of cmd.frontmatter?.relatedCommands || []) {
      const dstTopic = cmdToTopic.get(rel);
      if (!dstTopic || dstTopic === srcTopic || !nodeMap.has(dstTopic)) continue;
      const [a, b] = srcTopic < dstTopic ? [srcTopic, dstTopic] : [dstTopic, srcTopic];
      const key = `${a}|${b}`;
      edgeWeights.set(key, (edgeWeights.get(key) || 0) + 1);
    }
  }

  const nodes = Array.from(nodeMap.values());
  const edges = Array.from(edgeWeights.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, weight]) => {
      const [source, target] = key.split('|');
      return { source, target, weight };
    });

  const n = nodes.length;
  if (n === 0) return { width, height, nodes: [], edges };

  // Seeded initial positions on a perturbed circle
  const rng = createSeededRng(20261218);
  const pos = new Map();
  const cx = width / 2;
  const cy = height / 2;
  const radius = Math.min(width, height) * 0.34;
  nodes.forEach((node, idx) => {
    const angle = (2 * Math.PI * idx) / n;
    pos.set(node.slug, {
      x: cx + Math.cos(angle) * radius + (rng() - 0.5) * 18,
      y: cy + Math.sin(angle) * radius + (rng() - 0.5) * 18,
    });
  });

  const area = (width - 2 * padding) * (height - 2 * padding);
  const k = Math.sqrt(area / n);

  for (let iter = 0; iter < iterations; iter += 1) {
    const disp = new Map(nodes.map((nd) => [nd.slug, { dx: 0, dy: 0 }]));
    const temp = width * 0.12 * (1 - iter / iterations);

    // Repulsive forces
    for (let i = 0; i < n; i += 1) {
      for (let j = i + 1; j < n; j += 1) {
        const u = nodes[i].slug;
        const v = nodes[j].slug;
        const pu = pos.get(u);
        const pv = pos.get(v);
        const dx = pu.x - pv.x;
        const dy = pu.y - pv.y;
        const dist = Math.max(1, Math.hypot(dx, dy));
        const force = (k * k) / dist;
        const fx = (dx / dist) * force;
        const fy = (dy / dist) * force;
        disp.get(u).dx += fx;
        disp.get(u).dy += fy;
        disp.get(v).dx -= fx;
        disp.get(v).dy -= fy;
      }
    }

    // Attractive forces along edges
    for (const edge of edges) {
      const pu = pos.get(edge.source);
      const pv = pos.get(edge.target);
      const dx = pu.x - pv.x;
      const dy = pu.y - pv.y;
      const dist = Math.max(1, Math.hypot(dx, dy));
      const force = ((dist * dist) / k) * Math.min(2.2, 0.7 + edge.weight * 0.15);
      const fx = (dx / dist) * force;
      const fy = (dy / dist) * force;
      disp.get(edge.source).dx -= fx;
      disp.get(edge.source).dy -= fy;
      disp.get(edge.target).dx += fx;
      disp.get(edge.target).dy += fy;
    }

    // Apply displacements + mild centering gravity
    for (const node of nodes) {
      const p = pos.get(node.slug);
      const d = disp.get(node.slug);
      d.dx += (cx - p.x) * 0.04;
      d.dy += (cy - p.y) * 0.04;
      const len = Math.max(1, Math.hypot(d.dx, d.dy));
      const step = Math.min(len, temp);
      p.x = Math.min(width - padding, Math.max(padding, p.x + (d.dx / len) * step));
      p.y = Math.min(height - padding, Math.max(padding, p.y + (d.dy / len) * step));
    }
  }

  const laidOutNodes = nodes.map((node) => {
    const p = pos.get(node.slug);
    return {
      ...node,
      x: Math.round(p.x * 10) / 10,
      y: Math.round(p.y * 10) / 10,
    };
  });

  return { width, height, nodes: laidOutNodes, edges };
}

/**
 * Computes per-topic mastery 0..100 using MASTERY_WEIGHTS:
 * 30% commands viewed + 25% practice solved + 25% review Good/Easy + 10% tasks opened + 10% workflows completed.
 * Components with total === 0 are excluded from the denominator so topics without workflows/practice can reach 100.
 */
export function computeTopicMastery(totals = {}, progressCounts = {}, weights = MASTERY_WEIGHTS) {
  const keys = ['commands', 'practice', 'review', 'tasks', 'workflows'];
  let activeWeightSum = 0;
  let weightedScore = 0;

  for (const key of keys) {
    const total = Number(totals[key] || 0);
    if (total <= 0) continue;
    const w = Number(weights[key] || 0);
    const done = Math.min(total, Math.max(0, Number(progressCounts[key] || 0)));
    activeWeightSum += w;
    weightedScore += w * (done / total);
  }

  if (activeWeightSum <= 0) return 0;
  return Math.round((weightedScore / activeWeightSum) * 100);
}

/**
 * Computes streak with 1 freeze per 7 days across local calendar dates (DST-safe).
 * Never emits any guilt message.
 */
export function computeStreakWithFreeze(actionDatesInput = [], now = new Date()) {
  const activeSet = new Set();
  for (const d of actionDatesInput) {
    const key = toLocalDateKey(d);
    if (key) activeSet.add(key);
  }

  const todayKey = toLocalDateKey(now);
  const yesterdayKey = addLocalDays(todayKey, -1);

  let cursor = activeSet.has(todayKey)
    ? todayKey
    : activeSet.has(yesterdayKey)
      ? yesterdayKey
      : null;

  if (!cursor) {
    return {
      currentStreak: 0,
      freezesUsed: 0,
      freezeAvailable: true,
      activeDays: activeSet.size,
    };
  }

  let streak = 0;
  let freezesUsed = 0;
  let lastFreezeDay = null;

  while (true) {
    if (activeSet.has(cursor)) {
      streak += 1;
      cursor = addLocalDays(cursor, -1);
      continue;
    }

    // Check if a single-day gap can be bridged by a freeze (1 freeze per 7 days)
    const dayBeforeGap = addLocalDays(cursor, -1);
    const canUseFreeze =
      activeSet.has(dayBeforeGap) &&
      (!lastFreezeDay ||
        Math.abs(
          Math.round(
            (new Date(`${lastFreezeDay}T12:00:00`) - new Date(`${cursor}T12:00:00`)) / 86400000
          )
        ) >= STREAK_FREEZE_PERIOD_DAYS);

    if (canUseFreeze) {
      freezesUsed += 1;
      lastFreezeDay = cursor;
      cursor = dayBeforeGap;
      continue;
    }

    break;
  }

  const freezeAvailable =
    !lastFreezeDay ||
    Math.round(
      (new Date(`${todayKey}T12:00:00`) - new Date(`${lastFreezeDay}T12:00:00`)) / 86400000
    ) >= STREAK_FREEZE_PERIOD_DAYS;

  return {
    currentStreak: streak,
    freezesUsed,
    freezeAvailable,
    activeDays: activeSet.size,
  };
}

/**
 * Evaluates all badges against current user metrics.
 */
export function evaluateBadges(badges = [], metrics = {}) {
  return badges.map((badge) => {
    const rule = badge.rule || {};
    let value = 0;
    if (rule.metric === 'topicMastery' && rule.topic) {
      value = Number(metrics.topicMasteryMap?.[rule.topic] || 0);
    } else {
      value = Number(metrics[rule.metric] || 0);
    }
    const unlocked = value >= Number(rule.threshold || 1);
    return {
      ...badge,
      progressValue: value,
      unlocked,
    };
  });
}

/**
 * Rule-based "Your next best step" for a topic:
 * 1) due review cards in topic, 2) first unviewed beginner command, 3) unsolved practice problem.
 */
export function pickNextBestStep(node, userState = {}) {
  if (!node) return null;
  const dueInTopic = Number(userState.dueReviewByTopic?.[node.slug] || 0);
  if (dueInTopic > 0) {
    return {
      kind: 'review',
      label: `Review ${dueInTopic} due card${dueInTopic === 1 ? '' : 's'} in ${node.name}`,
      href: '/review',
    };
  }
  const viewedSet = userState.viewedCommands instanceof Set ? userState.viewedCommands : new Set();
  if (node.firstBeginnerCommand && !viewedSet.has(node.firstBeginnerCommand)) {
    return {
      kind: 'command',
      label: `Read beginner command: ${node.firstBeginnerCommand}`,
      href: `/command/${node.firstBeginnerCommand}`,
    };
  }
  if (node.practiceCommandSlug) {
    return {
      kind: 'practice',
      label: `Solve a ${node.name} practice problem`,
      href: `/practice/${node.slug}`,
    };
  }
  return {
    kind: 'browse',
    label: `Explore ${node.name} commands`,
    href: `/category/${node.slug}`,
  };
}
