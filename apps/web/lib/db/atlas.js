import { db } from './index.js';
import { triggerSync } from './sync.js';
import {
  computeStreakWithFreeze,
  computeTopicMastery,
  evaluateBadges,
  pickNextBestStep,
} from '@commandatlas/shared/atlas.js';
import { isCardDue, toLocalDateKey } from '@commandatlas/shared/sm2.js';

export const ATLAS_PROGRESS_EVENT = 'commandatlas:atlas-updated';

function emitAtlasUpdated() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(ATLAS_PROGRESS_EVENT));
  }
}

export async function recordCommandView20s(slug, topic = '') {
  if (!slug) return;
  const key = `cmd-view:${slug}`;
  const nowIso = new Date().toISOString();
  await db.progressLocal.put({
    key,
    pathSlug: key,
    topic: (topic || '').split('/')[0],
    stepIndex: 1,
    completedAt: nowIso,
    pendingSync: false,
  });
  emitAtlasUpdated();
  triggerSync();
}

export async function recordTaskOpened(slug, topic = '') {
  if (!slug) return;
  const key = `task-view:${slug}`;
  const nowIso = new Date().toISOString();
  await db.progressLocal.put({
    key,
    pathSlug: key,
    topic: (topic || '').split('/')[0],
    stepIndex: 1,
    completedAt: nowIso,
    pendingSync: false,
  });
  emitAtlasUpdated();
}

export async function computeClientAtlasState(atlasData) {
  const nodes = atlasData?.nodes || [];
  const badges = atlasData?.badges || [];

  const [progressRows, deckCards, seenBadgesMeta] = await Promise.all([
    db.progressLocal.toArray().catch(() => []),
    db.reviewDeck.toArray().catch(() => []),
    db.meta.get('unlocked_badges').catch(() => null),
  ]);

  const viewedCommands = new Set();
  const cmdTopicBySlug = new Map();
  const solvedPractice = new Set();
  const openedTasks = new Set();
  const completedWorkflows = new Set();
  const actionDates = [];

  for (const row of progressRows) {
    const k = String(row.key || '');
    if (k.startsWith('cmd-view:')) {
      const slug = k.slice('cmd-view:'.length);
      viewedCommands.add(slug);
      if (row.topic) cmdTopicBySlug.set(slug, row.topic);
      if (row.completedAt) actionDates.push(row.completedAt);
    } else if (k.startsWith('practice:') && row.status !== 'unsolved') {
      solvedPractice.add(k.slice('practice:'.length));
      if (row.completedAt) actionDates.push(row.completedAt);
    } else if (k.startsWith('task-view:')) {
      openedTasks.add(k.slice('task-view:'.length));
    } else if (k.startsWith('wf:')) {
      completedWorkflows.add(k.slice('wf:'.length));
    } else if (k.startsWith('rd-log:') && row.completedAt) {
      actionDates.push(row.completedAt);
    }
  }

  const todayKey = toLocalDateKey();
  const dueReviewByTopic = {};
  const goodEasyByTopic = {};
  let totalGoodEasy = 0;

  for (const card of deckCards) {
    const topic = (card.deck || 'general').split('/')[0];
    if (isCardDue(card, todayKey)) {
      dueReviewByTopic[topic] = (dueReviewByTopic[topic] || 0) + 1;
    }
    if ((card.box || 0) >= 1 && (card.reps || 0) > 0) {
      goodEasyByTopic[topic] = (goodEasyByTopic[topic] || 0) + 1;
      totalGoodEasy += 1;
    }
  }

  // Group command views by topic
  const cmdViewsByTopic = {};
  for (const [, topic] of cmdTopicBySlug.entries()) {
    cmdViewsByTopic[topic] = (cmdViewsByTopic[topic] || 0) + 1;
  }

  const topicMasteryMap = {};
  const enrichedNodes = nodes.map((node) => {
    const counts = {
      commands: cmdViewsByTopic[node.slug] || 0,
      practice: 0,
      review: goodEasyByTopic[node.slug] || 0,
      tasks: 0,
      workflows: 0,
    };
    const mastery = computeTopicMastery(node.totals, counts);
    topicMasteryMap[node.slug] = mastery;
    const nextBestStep = pickNextBestStep(node, { dueReviewByTopic, viewedCommands });
    return {
      ...node,
      counts,
      mastery,
      nextBestStep,
    };
  });

  const streak = computeStreakWithFreeze(actionDates);
  const topicsMastered = Object.values(topicMasteryMap).filter((m) => m >= 50).length;

  const evaluatedBadges = evaluateBadges(badges, {
    commandsViewed: viewedCommands.size,
    practiceSolved: solvedPractice.size,
    reviewGoodEasy: totalGoodEasy,
    tasksOpened: openedTasks.size,
    workflowsCompleted: completedWorkflows.size,
    streakDays: streak.currentStreak,
    topicsMastered,
    topicMasteryMap,
  });

  const previouslySeen = new Set(Array.isArray(seenBadgesMeta?.value) ? seenBadgesMeta.value : []);
  const newlyUnlocked = evaluatedBadges.filter((b) => b.unlocked && !previouslySeen.has(b.id));

  if (newlyUnlocked.length > 0) {
    const nextSeen = Array.from(new Set([...previouslySeen, ...newlyUnlocked.map((b) => b.id)]));
    await db.meta.put({ key: 'unlocked_badges', value: nextSeen }).catch(() => {});
  }

  return {
    nodes: enrichedNodes,
    streak,
    badges: evaluatedBadges,
    newlyUnlocked,
    topicMasteryMap,
  };
}
