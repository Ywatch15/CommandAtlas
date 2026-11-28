'use client';
import { db } from './db/index.js';
import { toLocalDateKey } from './activityStats.js';

const RECENT_META_KEY = 'recent_history';
const LAST_SESSION_KEY = 'last_session_route';
const ACTIVITY_DAYS_META_KEY = 'activity_days';
const MAX_RECENT_ITEMS = 8;

/**
 * Derives a trackable recent entry from a pathname, or returns null for utility routes.
 * @param {string} pathname
 * @returns {{ href: string, kind: string, slug: string, label: string } | null}
 */
export function describeTrackableRoute(pathname) {
  if (!pathname || typeof pathname !== 'string') return null;

  if (pathname.startsWith('/command/')) {
    const slug = pathname.slice('/command/'.length).split('/')[0];
    if (!slug) return null;
    return { href: `/command/${slug}`, kind: 'command', slug, label: slug };
  }
  if (pathname.startsWith('/how/')) {
    const slug = pathname.slice('/how/'.length).split('/')[0];
    if (!slug) return null;
    return {
      href: `/how/${slug}`,
      kind: 'task',
      slug,
      label: slug.replace(/^how-/, '').replace(/-/g, ' '),
    };
  }
  if (pathname.startsWith('/category/')) {
    const slug = pathname.slice('/category/'.length).split('/')[0];
    if (!slug) return null;
    return { href: `/category/${slug}`, kind: 'category', slug, label: slug.replace(/-/g, ' ') };
  }
  if (pathname.startsWith('/learn/')) {
    const slug = pathname.slice('/learn/'.length).split('/')[0];
    if (!slug) return null;
    return { href: `/learn/${slug}`, kind: 'learn', slug, label: slug.replace(/-/g, ' ') };
  }
  if (pathname.startsWith('/workflow/')) {
    const slug = pathname.slice('/workflow/'.length).split('/')[0];
    if (!slug) return null;
    return { href: `/workflow/${slug}`, kind: 'workflow', slug, label: slug.replace(/-/g, ' ') };
  }
  if (pathname === '/explain') {
    return { href: '/explain', kind: 'tool', slug: 'explain', label: 'Explain Command' };
  }
  if (pathname.startsWith('/practice/') && pathname !== '/practice/all') {
    const slug = pathname.slice('/practice/'.length).split('/')[0];
    return { href: `/practice/${slug}`, kind: 'practice', slug, label: `Practice: ${slug}` };
  }
  if (pathname.startsWith('/interview-prep/') && pathname !== '/interview-prep/all') {
    const slug = pathname.slice('/interview-prep/'.length).split('/')[0];
    return {
      href: `/interview-prep/${slug}`,
      kind: 'interview',
      slug,
      label: `Interview: ${slug}`,
    };
  }
  return null;
}

export async function recordRecentVisit(pathname) {
  const entry = describeTrackableRoute(pathname);
  if (!entry) return;

  const item = {
    ...entry,
    visitedAt: new Date().toISOString(),
  };

  try {
    await db.meta.put({ key: LAST_SESSION_KEY, value: item });
    const row = await db.meta.get(RECENT_META_KEY);
    const existing = Array.isArray(row?.value) ? row.value : [];
    const deduped = [item, ...existing.filter((x) => x && x.href !== item.href)].slice(
      0,
      MAX_RECENT_ITEMS
    );
    await db.meta.put({ key: RECENT_META_KEY, value: deduped });

    const todayKey = toLocalDateKey();
    if (todayKey) {
      const activityRow = await db.meta.get(ACTIVITY_DAYS_META_KEY);
      const dayMap =
        activityRow?.value && typeof activityRow.value === 'object' ? { ...activityRow.value } : {};
      dayMap[todayKey] = (dayMap[todayKey] || 0) + 1;
      await db.meta.put({ key: ACTIVITY_DAYS_META_KEY, value: dayMap });
    }
  } catch {
    // IndexedDB unavailable
  }
}

export async function getRecentVisits() {
  try {
    const [recentRow, lastRow] = await Promise.all([
      db.meta.get(RECENT_META_KEY),
      db.meta.get(LAST_SESSION_KEY),
    ]);
    return {
      recent: Array.isArray(recentRow?.value) ? recentRow.value : [],
      lastVisited: lastRow?.value || null,
    };
  } catch {
    return { recent: [], lastVisited: null };
  }
}

/**
 * Triggers native View Transitions API when supported and motion is enabled,
 * falling back cleanly to router.push().
 */
export function navigateWithTransition(router, href) {
  if (!router || !href) return;
  const reduceMotion =
    typeof window !== 'undefined' &&
    (document.documentElement.dataset.reducedMotion === 'reduce' ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  if (
    !reduceMotion &&
    typeof document !== 'undefined' &&
    typeof document.startViewTransition === 'function'
  ) {
    document.startViewTransition(() => {
      router.push(href);
    });
    return;
  }
  router.push(href);
}
