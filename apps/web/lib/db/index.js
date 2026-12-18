import Dexie from 'dexie';

export const db = new Dexie('commandatlas_db');

db.version(1).stores({
  commands: 'slug, category',
  workflows: 'slug, category',
  categories: 'slug, parent',
  tags: 'slug',
  learningPaths: 'slug',
  searchIndex: 'token',
  packs: 'packId',
  bookmarksLocal: 'commandSlug',
  notesLocal: 'commandSlug',
  meta: 'key',
});

db.version(2).stores({
  progressLocal: 'key, pathSlug, stepIndex, pendingSync',
});

db.version(3).stores({
  tasks: 'slug, category',
});

db.version(4).stores({
  errors: 'slug, category',
});

db.version(5).stores({
  reviewDeck: 'id, deck, due, suspended, pendingSync',
});

db.version(6).stores({
  builders: 'slug, category',
});
