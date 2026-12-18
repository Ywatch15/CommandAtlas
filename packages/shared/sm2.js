/**
 * Deterministic SM-2 spaced-repetition scheduler & Review Deck helpers.
 * Pure, offline, no AI, no Math.random().
 */

export const REVIEW_GRADES = {
  AGAIN: 1,
  HARD: 2,
  GOOD: 3,
  EASY: 4,
};

/**
 * Formats a Date or YYYY-MM-DD string as a local calendar date key (YYYY-MM-DD).
 */
export function toLocalDateKey(input = new Date()) {
  if (typeof input === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(input)) {
    return input;
  }
  const date = input instanceof Date ? input : new Date(input);
  if (Number.isNaN(date.getTime())) {
    const fallback = new Date();
    return `${fallback.getFullYear()}-${String(fallback.getMonth() + 1).padStart(2, '0')}-${String(fallback.getDate()).padStart(2, '0')}`;
  }
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Adds calendar days safely across DST boundaries by anchoring at local noon (12:00).
 */
export function addLocalDays(dateInput, deltaDays) {
  const key = toLocalDateKey(dateInput);
  const [y, m, d] = key.split('-').map(Number);
  const anchor = new Date(y, m - 1, d, 12, 0, 0, 0);
  anchor.setDate(anchor.getDate() + Number(deltaDays || 0));
  return toLocalDateKey(anchor);
}

function roundEase(value) {
  return Math.round(value * 100) / 100;
}

export function createReviewCard({
  id,
  front,
  back,
  deck,
  sourceType = 'interview',
  sourceSlug = '',
  now = new Date(),
}) {
  const nowDate = now instanceof Date ? now : new Date(now);
  const todayKey = toLocalDateKey(nowDate);
  const nowIso = nowDate.toISOString();
  return {
    id,
    front,
    back,
    deck: deck || 'general',
    sourceType,
    sourceSlug,
    box: 0,
    interval: 0,
    ease: 2.5,
    due: todayKey,
    lapses: 0,
    reps: 0,
    suspended: false,
    lastReviewedAt: null,
    updatedAt: nowIso,
    pendingSync: true,
  };
}

/**
 * Deterministic SM-2 scheduling for grades 1 (Again), 2 (Hard), 3 (Good), 4 (Easy).
 */
export function scheduleReview(card, grade, now = new Date()) {
  const g = Number(grade);
  if (![1, 2, 3, 4].includes(g)) {
    throw new Error(`Invalid review grade: ${grade}`);
  }

  const nowDate = now instanceof Date ? now : new Date(now);
  const todayKey = toLocalDateKey(nowDate);
  const nowIso = nowDate.toISOString();

  let box = Number.isFinite(card.box) ? card.box : 0;
  let interval = Number.isFinite(card.interval) ? card.interval : 0;
  let ease = Number.isFinite(card.ease) ? card.ease : 2.5;
  let lapses = Number.isFinite(card.lapses) ? card.lapses : 0;
  let reps = Number.isFinite(card.reps) ? card.reps : 0;

  if (g === REVIEW_GRADES.AGAIN) {
    box = 0;
    reps = 0;
    interval = 1;
    lapses += 1;
    ease = roundEase(Math.max(1.3, ease - 0.2));
  } else if (g === REVIEW_GRADES.HARD) {
    reps += 1;
    box = Math.max(1, box);
    interval = reps === 1 ? 1 : Math.max(1, Math.round(interval * 1.2));
    ease = roundEase(Math.max(1.3, ease - 0.15));
  } else if (g === REVIEW_GRADES.GOOD) {
    reps += 1;
    box += 1;
    if (reps === 1) {
      interval = 1;
    } else if (reps === 2) {
      interval = 6;
    } else {
      interval = Math.max(1, Math.round(interval * ease));
    }
    ease = roundEase(ease);
  } else if (g === REVIEW_GRADES.EASY) {
    reps += 1;
    box += 1;
    if (reps === 1) {
      interval = 4;
    } else {
      interval = Math.max(1, Math.round(interval * ease * 1.3));
    }
    ease = roundEase(Math.min(3.5, Math.max(1.3, ease + 0.15)));
  }

  return {
    ...card,
    box,
    interval,
    ease,
    due: addLocalDays(todayKey, interval),
    lapses,
    reps,
    lastReviewedAt: nowIso,
    updatedAt: nowIso,
    pendingSync: true,
  };
}

export function isCardDue(card, todayKey = toLocalDateKey()) {
  if (!card || card.suspended) return false;
  return String(card.due || todayKey) <= todayKey;
}

export function getDueCards(cards = [], options = {}) {
  const todayKey = options.todayKey || toLocalDateKey();
  const deck = options.deck && options.deck !== 'all' ? options.deck : null;
  const newLimit = Number.isFinite(options.newLimit) ? options.newLimit : 20;
  const newUsedToday = Number.isFinite(options.newUsedToday) ? options.newUsedToday : 0;
  const remainingNew = Math.max(0, newLimit - newUsedToday);

  const dueAll = cards
    .filter((c) => isCardDue(c, todayKey) && (!deck || c.deck === deck))
    .sort((a, b) => {
      const cmp = String(a.due).localeCompare(String(b.due));
      return cmp !== 0 ? cmp : String(a.id).localeCompare(String(b.id));
    });

  const reviewDue = dueAll.filter((c) => (c.reps || 0) > 0);
  const newDue = dueAll.filter((c) => (c.reps || 0) === 0).slice(0, remainingNew);

  return [...reviewDue, ...newDue];
}

export function encodeReviewProgressSlug(card) {
  const easeInt = Math.round((Number(card.ease) || 2.5) * 100);
  const suspended = card.suspended ? 1 : 0;
  const due = toLocalDateKey(card.due || new Date());
  return `rd:${card.id}|${card.interval || 0}|${easeInt}|${card.lapses || 0}|${card.reps || 0}|${suspended}|${due}`;
}

export function decodeReviewProgressSlug(pathSlug, stepIndex = 0, completedAt = null) {
  if (typeof pathSlug !== 'string' || !pathSlug.startsWith('rd:')) return null;
  const parts = pathSlug.slice(3).split('|');
  if (parts.length < 7) return null;
  const [id, intervalStr, easeStr, lapsesStr, repsStr, suspendedStr, due] = parts;
  if (!id) return null;
  return {
    id,
    box: Number(stepIndex) || 0,
    interval: Number(intervalStr) || 0,
    ease: (Number(easeStr) || 250) / 100,
    lapses: Number(lapsesStr) || 0,
    reps: Number(repsStr) || 0,
    suspended: suspendedStr === '1',
    due: /^\d{4}-\d{2}-\d{2}$/.test(due) ? due : toLocalDateKey(),
    updatedAt: completedAt ? new Date(completedAt).toISOString() : new Date().toISOString(),
  };
}
