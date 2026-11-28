/**
 * Deterministic local streak & 12-week activity heatmap aggregation.
 */

export function toLocalDateKey(input = new Date()) {
  const date = input instanceof Date ? input : new Date(input);
  if (Number.isNaN(date.getTime())) return null;
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function addDays(date, delta) {
  const copy = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  copy.setDate(copy.getDate() + delta);
  return copy;
}

function scoreLevel(count) {
  if (!count || count <= 0) return 0;
  if (count === 1) return 1;
  if (count <= 3) return 2;
  if (count <= 6) return 3;
  return 4;
}

/**
 * Computes currentStreak, longestStreak, active days, and 12-week (84-day) heatmap grid.
 * @param {Record<string, number>} dayCounts
 * @param {Date} [nowDate]
 */
export function computeActivityStats(dayCounts = {}, nowDate = new Date()) {
  const normalized = {};
  for (const [k, v] of Object.entries(dayCounts || {})) {
    if (/^\d{4}-\d{2}-\d{2}$/.test(k) && typeof v === 'number' && v > 0) {
      normalized[k] = v;
    }
  }

  const today = new Date(nowDate.getFullYear(), nowDate.getMonth(), nowDate.getDate());
  const todayKey = toLocalDateKey(today);
  const yesterdayKey = toLocalDateKey(addDays(today, -1));

  // Current streak counts backward from today (or yesterday if nothing logged today yet)
  let currentStreak = 0;
  let cursor = normalized[todayKey] ? today : normalized[yesterdayKey] ? addDays(today, -1) : null;
  if (cursor) {
    while (normalized[toLocalDateKey(cursor)] > 0) {
      currentStreak += 1;
      cursor = addDays(cursor, -1);
    }
  }

  // Longest streak across all recorded active dates
  const activeDates = Object.keys(normalized).sort();
  let longestStreak = 0;
  let running = 0;
  let prevDay = null;
  for (const key of activeDates) {
    const [y, m, d] = key.split('-').map(Number);
    const curDay = new Date(y, m - 1, d);
    if (prevDay && Math.round((curDay - prevDay) / 86400000) === 1) {
      running += 1;
    } else {
      running = 1;
    }
    if (running > longestStreak) longestStreak = running;
    prevDay = curDay;
  }

  // Build 12 weeks x 7 days ending on Saturday of current week (or 84 days ending today)
  const totalDays = 84;
  const cells = [];
  for (let offset = totalDays - 1; offset >= 0; offset -= 1) {
    const day = addDays(today, -offset);
    const key = toLocalDateKey(day);
    const count = normalized[key] || 0;
    cells.push({
      date: key,
      count,
      level: scoreLevel(count),
      weekday: day.getDay(),
    });
  }

  const weeks = [];
  for (let i = 0; i < cells.length; i += 7) {
    weeks.push(cells.slice(i, i + 7));
  }

  const totalEvents = Object.values(normalized).reduce((sum, n) => sum + n, 0);

  return {
    currentStreak,
    longestStreak,
    totalActiveDays: activeDates.length,
    totalEvents,
    weeks,
  };
}
