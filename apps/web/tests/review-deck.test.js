import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  REVIEW_GRADES,
  addLocalDays,
  createReviewCard,
  decodeReviewProgressSlug,
  encodeReviewProgressSlug,
  getDueCards,
  isCardDue,
  scheduleReview,
  toLocalDateKey,
} from '../../../packages/shared/sm2.js';
import { DEFAULT_DISPLAY_PREFS, normalizeDisplayPrefs } from '../lib/displayPrefs.js';

describe('Review Deck — Deterministic SM-2 Scheduler & Edge Cases', () => {
  it('computes fixed intervals for Good over 10 consecutive reviews', () => {
    let card = createReviewCard({
      id: 'grep:0',
      front: 'What does grep -i do?',
      back: 'Case-insensitive matching.',
      deck: 'linux',
      now: new Date(2026, 0, 1, 10, 0, 0),
    });

    const expectedIntervals = [1, 6, 15, 38, 95, 238, 595, 1488, 3720, 9300];
    const actualIntervals = [];
    for (let i = 0; i < 10; i += 1) {
      card = scheduleReview(card, REVIEW_GRADES.GOOD, new Date(`${card.due}T12:00:00`));
      actualIntervals.push(card.interval);
    }

    assert.deepEqual(actualIntervals, expectedIntervals);
    assert.equal(card.box, 10);
    assert.equal(card.lapses, 0);
    assert.equal(card.ease, 2.5);
  });

  it('computes fixed intervals for Hard and Easy over 10 consecutive reviews', () => {
    let hardCard = createReviewCard({
      id: 'ssh:0',
      front: 'Q',
      back: 'A',
      deck: 'ssh',
      now: new Date(2026, 0, 1, 10, 0, 0),
    });
    const hardIntervals = [];
    for (let i = 0; i < 10; i += 1) {
      hardCard = scheduleReview(hardCard, REVIEW_GRADES.HARD, new Date(`${hardCard.due}T12:00:00`));
      hardIntervals.push(hardCard.interval);
    }
    assert.deepEqual(hardIntervals, [1, 1, 1, 1, 1, 1, 1, 1, 1, 1]);
    assert.equal(hardCard.ease, 1.3);

    let easyCard = createReviewCard({
      id: 'git:0',
      front: 'Q',
      back: 'A',
      deck: 'git',
      now: new Date(2026, 0, 1, 10, 0, 0),
    });
    const easyIntervals = [];
    for (let i = 0; i < 10; i += 1) {
      easyCard = scheduleReview(easyCard, REVIEW_GRADES.EASY, new Date(`${easyCard.due}T12:00:00`));
      easyIntervals.push(easyCard.interval);
    }
    assert.deepEqual(easyIntervals, [4, 14, 51, 196, 790, 3338, 14754, 67131, 305446, 1389779]);
    assert.equal(easyCard.ease, 3.5);
  });

  it('resets box and reps on Again while incrementing lapses and lowering ease', () => {
    let card = createReviewCard({
      id: 'find:0',
      front: 'Q',
      back: 'A',
      deck: 'file-systems',
      now: new Date(2026, 0, 1, 10, 0, 0),
    });
    card = scheduleReview(card, REVIEW_GRADES.GOOD, new Date('2026-01-01T12:00:00'));
    card = scheduleReview(card, REVIEW_GRADES.GOOD, new Date('2026-01-02T12:00:00'));
    assert.equal(card.box, 2);
    assert.equal(card.interval, 6);

    const againCard = scheduleReview(card, REVIEW_GRADES.AGAIN, new Date('2026-01-08T12:00:00'));
    assert.equal(againCard.box, 0);
    assert.equal(againCard.reps, 0);
    assert.equal(againCard.interval, 1);
    assert.equal(againCard.lapses, 1);
    assert.equal(againCard.ease, 2.3);
    assert.equal(againCard.due, '2026-01-09');
  });

  it('handles due-date arithmetic safely across DST spring-forward, fall-back, and year rollover', () => {
    assert.equal(addLocalDays('2026-03-07', 1), '2026-03-08');
    assert.equal(addLocalDays('2026-03-08', 1), '2026-03-09');
    assert.equal(addLocalDays('2026-10-31', 2), '2026-11-02');
    assert.equal(addLocalDays('2026-12-31', 1), '2027-01-01');
    assert.equal(toLocalDateKey(new Date(2026, 2, 8, 23, 59, 59)), '2026-03-08');
  });

  it('enforces daily new card limit and excludes suspended cards', () => {
    const cards = [
      {
        ...createReviewCard({ id: 'a:0', front: 'Q1', back: 'A1', deck: 'bash' }),
        due: '2026-12-18',
      },
      {
        ...createReviewCard({ id: 'b:0', front: 'Q2', back: 'A2', deck: 'bash' }),
        due: '2026-12-18',
      },
      {
        ...createReviewCard({ id: 'c:0', front: 'Q3', back: 'A3', deck: 'bash' }),
        due: '2026-12-18',
        suspended: true,
      },
      {
        ...createReviewCard({ id: 'd:0', front: 'Q4', back: 'A4', deck: 'bash' }),
        due: '2026-12-18',
        reps: 2,
        box: 2,
      },
    ];

    assert.equal(isCardDue(cards[2], '2026-12-18'), false);
    const due = getDueCards(cards, { todayKey: '2026-12-18', newLimit: 1, newUsedToday: 0 });
    assert.deepEqual(
      due.map((c) => c.id),
      ['d:0', 'a:0']
    );
  });

  it('round-trips Review Deck progress sync slug encoding and DisplayPrefs limit', () => {
    const card = {
      id: 'grep:2',
      box: 3,
      interval: 15,
      ease: 2.65,
      lapses: 1,
      reps: 3,
      suspended: true,
      due: '2026-12-25',
      updatedAt: '2026-12-18T10:00:00.000Z',
    };
    const encoded = encodeReviewProgressSlug(card);
    const decoded = decodeReviewProgressSlug(encoded, card.box, card.updatedAt);
    assert.deepEqual(decoded, card);

    assert.equal(DEFAULT_DISPLAY_PREFS.reviewNewLimit, 20);
    assert.equal(normalizeDisplayPrefs({ reviewNewLimit: 50 }).reviewNewLimit, 50);
    assert.equal(normalizeDisplayPrefs({ reviewNewLimit: -5 }).reviewNewLimit, 20);
  });
});
