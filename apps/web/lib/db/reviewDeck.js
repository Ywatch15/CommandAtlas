import { db } from './index.js';
import { triggerSync } from './sync.js';
import {
  createReviewCard,
  getDueCards,
  scheduleReview,
  toLocalDateKey,
} from '@commandatlas/shared/sm2.js';

export const REVIEW_DECK_EVENT = 'commandatlas:review-deck-updated';

function emitDeckUpdated() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(REVIEW_DECK_EVENT));
  }
}

export async function getAllDeckCards() {
  return await db.reviewDeck.toArray();
}

export async function addCardToDeck(input) {
  const existing = await db.reviewDeck.get(input.id);
  if (existing) return existing;
  const card = createReviewCard(input);
  await db.reviewDeck.put(card);
  emitDeckUpdated();
  triggerSync();
  return card;
}

export async function addTopicCardsToDeck(inputs = []) {
  let addedCount = 0;
  await db.transaction('rw', db.reviewDeck, async () => {
    for (const input of inputs) {
      const existing = await db.reviewDeck.get(input.id);
      if (!existing) {
        await db.reviewDeck.put(createReviewCard(input));
        addedCount += 1;
      }
    }
  });
  if (addedCount > 0) {
    emitDeckUpdated();
    triggerSync();
  }
  return addedCount;
}

export async function reviewDeckCard(id, grade, now = new Date()) {
  const existing = await db.reviewDeck.get(id);
  if (!existing) return null;
  const updated = scheduleReview(existing, grade, now);
  const nowIso = updated.updatedAt;
  const todayKey = toLocalDateKey(now);

  await db.transaction('rw', db.reviewDeck, db.progressLocal, async () => {
    await db.reviewDeck.put(updated);
    await db.progressLocal.put({
      key: `rd-log:${id}:${todayKey}:${Date.now()}`,
      pathSlug: `rd:${id}`,
      stepIndex: updated.box,
      completedAt: nowIso,
      pendingSync: false,
    });
  });

  emitDeckUpdated();
  triggerSync();
  return updated;
}

export async function toggleSuspendDeckCard(id) {
  const existing = await db.reviewDeck.get(id);
  if (!existing) return null;
  const updated = {
    ...existing,
    suspended: !existing.suspended,
    updatedAt: new Date().toISOString(),
    pendingSync: true,
  };
  await db.reviewDeck.put(updated);
  emitDeckUpdated();
  triggerSync();
  return updated;
}

export async function getNewCardsUsedToday(todayKey = toLocalDateKey()) {
  const rows = await db.progressLocal
    .filter((r) => typeof r.key === 'string' && r.key.startsWith('rd-log:'))
    .toArray();
  const seenIds = new Set();
  for (const r of rows) {
    if (r.completedAt && toLocalDateKey(r.completedAt) === todayKey) {
      seenIds.add(r.pathSlug);
    }
  }
  return seenIds.size;
}

export async function getDueDeckSummary(newLimit = 20, todayKey = toLocalDateKey()) {
  const [cards, newUsedToday] = await Promise.all([
    db.reviewDeck.toArray(),
    getNewCardsUsedToday(todayKey),
  ]);
  const dueCards = getDueCards(cards, { todayKey, newLimit, newUsedToday });
  return {
    totalCards: cards.length,
    dueCount: dueCards.length,
    dueCards,
  };
}
