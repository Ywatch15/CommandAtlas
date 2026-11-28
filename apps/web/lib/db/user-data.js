import { db } from './index.js';

export const DEFAULT_COLLECTION = 'General';
const COLLECTIONS_META_KEY = 'bookmark_collections';

export async function isBookmarked(commandSlug) {
  if (!commandSlug) return false;
  try {
    const item = await db.bookmarksLocal.get(commandSlug);
    return Boolean(item);
  } catch {
    return false;
  }
}

export async function toggleBookmark(commandSlug, collection = DEFAULT_COLLECTION) {
  if (!commandSlug) return false;
  try {
    const existing = await db.bookmarksLocal.get(commandSlug);
    if (existing) {
      await db.bookmarksLocal.delete(commandSlug);
      return false;
    } else {
      const count = await db.bookmarksLocal.count();
      await db.bookmarksLocal.put({
        commandSlug,
        collection: collection || DEFAULT_COLLECTION,
        order: count,
        createdAt: new Date().toISOString(),
        pendingSync: true,
      });
      return true;
    }
  } catch {
    return false;
  }
}

export async function getLocalBookmarks() {
  try {
    const items = await db.bookmarksLocal.toArray();
    return items.sort((a, b) => {
      const orderA = typeof a.order === 'number' ? a.order : Number.MAX_SAFE_INTEGER;
      const orderB = typeof b.order === 'number' ? b.order : Number.MAX_SAFE_INTEGER;
      if (orderA !== orderB) return orderA - orderB;
      return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();
    });
  } catch {
    return [];
  }
}

export async function getBookmarkCollections() {
  try {
    const [metaRow, bookmarks] = await Promise.all([
      db.meta.get(COLLECTIONS_META_KEY),
      db.bookmarksLocal.toArray(),
    ]);
    const list = new Set([DEFAULT_COLLECTION]);
    if (Array.isArray(metaRow?.value)) {
      for (const name of metaRow.value) {
        if (typeof name === 'string' && name.trim()) list.add(name.trim());
      }
    }
    for (const bm of bookmarks) {
      if (typeof bm.collection === 'string' && bm.collection.trim()) {
        list.add(bm.collection.trim());
      }
    }
    return Array.from(list);
  } catch {
    return [DEFAULT_COLLECTION];
  }
}

export async function createBookmarkCollection(name) {
  const clean = (name || '').trim().slice(0, 32);
  if (!clean) return getBookmarkCollections();
  const existing = await getBookmarkCollections();
  if (!existing.includes(clean)) {
    const next = [...existing, clean];
    await db.meta.put({ key: COLLECTIONS_META_KEY, value: next });
    return next;
  }
  return existing;
}

export async function deleteBookmarkCollection(name) {
  if (!name || name === DEFAULT_COLLECTION) return getBookmarkCollections();
  const existing = await getBookmarkCollections();
  const next = existing.filter((c) => c !== name);
  await db.meta.put({ key: COLLECTIONS_META_KEY, value: next });
  const bookmarks = await db.bookmarksLocal.toArray();
  await db.transaction('rw', db.bookmarksLocal, async () => {
    for (const bm of bookmarks) {
      if ((bm.collection || DEFAULT_COLLECTION) === name) {
        await db.bookmarksLocal.update(bm.commandSlug, {
          collection: DEFAULT_COLLECTION,
          pendingSync: true,
        });
      }
    }
  });
  return next;
}

export async function setBookmarkCollection(commandSlug, collection) {
  if (!commandSlug) return;
  const clean = (collection || DEFAULT_COLLECTION).trim() || DEFAULT_COLLECTION;
  try {
    const existing = await db.bookmarksLocal.get(commandSlug);
    if (!existing) return;
    await db.bookmarksLocal.update(commandSlug, {
      collection: clean,
      pendingSync: true,
    });
  } catch {
    // ignore
  }
}

export async function reorderBookmarks(orderedSlugs) {
  if (!Array.isArray(orderedSlugs) || orderedSlugs.length === 0) return;
  try {
    await db.transaction('rw', db.bookmarksLocal, async () => {
      for (let idx = 0; idx < orderedSlugs.length; idx += 1) {
        await db.bookmarksLocal.update(orderedSlugs[idx], { order: idx });
      }
    });
  } catch {
    // ignore
  }
}

export async function getNote(commandSlug) {
  if (!commandSlug) return null;
  try {
    const note = await db.notesLocal.get(commandSlug);
    return note ? note.content : '';
  } catch {
    return '';
  }
}

export async function saveNote(commandSlug, content) {
  if (!commandSlug) return null;
  const raw = (content || '').toString();
  if (!raw.trim()) {
    await db.notesLocal.delete(commandSlug);
    return null;
  }
  const record = {
    commandSlug,
    content: raw, // Plain text only per ADR-010
    updatedAt: new Date().toISOString(),
    pendingSync: true,
  };
  await db.notesLocal.put(record);
  return record;
}

export async function getLocalNotes() {
  try {
    const notes = await db.notesLocal.toArray();
    return notes.sort(
      (a, b) => new Date(b.updatedAt || 0).getTime() - new Date(a.updatedAt || 0).getTime()
    );
  } catch {
    return [];
  }
}
