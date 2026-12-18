'use client';
import { useState, useEffect } from 'react';
import { db } from './index.js';

export function isClientOffline() {
  return typeof navigator !== 'undefined' && navigator.onLine === false;
}

/**
 * Merges static catalog items with local IndexedDB items by key when online,
 * or restricts exclusively to downloaded IndexedDB items when offline.
 */
export function resolveCatalogItems(
  staticItems = [],
  localItems = [],
  isOffline = false,
  getKey = (item) => item?.slug
) {
  const safeStatic = Array.isArray(staticItems) ? staticItems : [];
  const safeLocal = Array.isArray(localItems) ? localItems : [];
  if (isOffline) {
    return safeLocal;
  }
  if (safeLocal.length === 0) return safeStatic;

  const merged = new Map();
  for (const item of safeStatic) {
    const key = getKey(item);
    if (key) merged.set(key, item);
  }
  for (const item of safeLocal) {
    const key = getKey(item);
    if (key) merged.set(key, item);
  }
  return Array.from(merged.values());
}

export function subscribeOnlineStatus(onChange) {
  if (typeof window === 'undefined') return () => {};
  window.addEventListener('online', onChange);
  window.addEventListener('offline', onChange);
  window.addEventListener('commandatlas:refresh', onChange);
  return () => {
    window.removeEventListener('online', onChange);
    window.removeEventListener('offline', onChange);
    window.removeEventListener('commandatlas:refresh', onChange);
  };
}

export function useIndexedDBCategory(
  slug,
  staticCategory,
  staticCommands,
  staticAllCategories = []
) {
  const [category, setCategory] = useState(staticCategory);
  const [commands, setCommands] = useState(staticCommands || []);
  const [allCategories, setAllCategories] = useState(staticAllCategories || []);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    async function load() {
      const offline = isClientOffline();
      try {
        const [localCat, localAllCats, localCmds] = await Promise.all([
          db.categories.get(slug),
          db.categories.toArray(),
          db.commands.where('category').startsWith(slug).toArray(),
        ]);

        if (!active) return;

        setCategory(offline ? localCat || null : localCat || staticCategory);
        setAllCategories(resolveCatalogItems(staticAllCategories, localAllCats, offline));
        setCommands(resolveCatalogItems(staticCommands, localCmds, offline));
      } catch {
        if (!active) return;
        if (offline) {
          setCategory(null);
          setAllCategories([]);
          setCommands([]);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    load();
    const unsub = subscribeOnlineStatus(load);

    return () => {
      active = false;
      unsub();
    };
  }, [slug, staticCategory, staticCommands, staticAllCategories]);

  return { category, commands, allCategories, loading };
}

export function useIndexedDBCommand(slug, staticCommand, staticAllCategories = []) {
  const [command, setCommand] = useState(staticCommand);
  const [allCategories, setAllCategories] = useState(staticAllCategories || []);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    async function load() {
      const offline = isClientOffline();
      try {
        const [localCmd, localAllCats] = await Promise.all([
          db.commands.get(slug),
          db.categories.toArray(),
        ]);

        if (!active) return;

        setCommand(offline ? localCmd || null : localCmd || staticCommand);
        setAllCategories(resolveCatalogItems(staticAllCategories, localAllCats, offline));
      } catch {
        if (!active) return;
        if (offline) {
          setCommand(null);
          setAllCategories([]);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    load();
    const unsub = subscribeOnlineStatus(load);

    return () => {
      active = false;
      unsub();
    };
  }, [slug, staticCommand, staticAllCategories]);

  return { command, allCategories, loading };
}

export function useIndexedDBWorkflow(slug, staticWorkflow, staticAllCategories = []) {
  const [workflow, setWorkflow] = useState(staticWorkflow);
  const [allCategories, setAllCategories] = useState(staticAllCategories || []);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    async function load() {
      const offline = isClientOffline();
      try {
        const [localWf, localAllCats] = await Promise.all([
          db.workflows.get(slug),
          db.categories.toArray(),
        ]);

        if (!active) return;

        setWorkflow(offline ? localWf || null : localWf || staticWorkflow);
        setAllCategories(resolveCatalogItems(staticAllCategories, localAllCats, offline));
      } catch {
        if (!active) return;
        if (offline) {
          setWorkflow(null);
          setAllCategories([]);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    load();
    const unsub = subscribeOnlineStatus(load);

    return () => {
      active = false;
      unsub();
    };
  }, [slug, staticWorkflow, staticAllCategories]);

  return { workflow, allCategories, loading };
}

export function useIndexedDBTask(slug, staticTask, staticAllCategories = []) {
  const [task, setTask] = useState(staticTask);
  const [allCategories, setAllCategories] = useState(staticAllCategories || []);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    async function load() {
      const offline = isClientOffline();
      try {
        const [localTask, localAllCats] = await Promise.all([
          db.tasks.get(slug),
          db.categories.toArray(),
        ]);

        if (!active) return;

        setTask(offline ? localTask || null : localTask || staticTask);
        setAllCategories(resolveCatalogItems(staticAllCategories, localAllCats, offline));
      } catch {
        if (!active) return;
        if (offline) {
          setTask(null);
          setAllCategories([]);
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    load();
    const unsub = subscribeOnlineStatus(load);
    return () => {
      active = false;
      unsub();
    };
  }, [slug, staticTask, staticAllCategories]);

  return { task, allCategories, loading };
}

export function useIndexedDBError(slug, staticError, staticAllCategories = []) {
  const [errorRecord, setErrorRecord] = useState(staticError);
  const [allCategories, setAllCategories] = useState(staticAllCategories || []);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    async function load() {
      const offline = isClientOffline();
      try {
        const [localErr, localAllCats] = await Promise.all([
          db.errors.get(slug),
          db.categories.toArray(),
        ]);

        if (!active) return;

        setErrorRecord(offline ? localErr || null : localErr || staticError);
        setAllCategories(resolveCatalogItems(staticAllCategories, localAllCats, offline));
      } catch {
        if (!active) return;
        if (offline) {
          setErrorRecord(null);
          setAllCategories([]);
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    load();
    const unsub = subscribeOnlineStatus(load);
    return () => {
      active = false;
      unsub();
    };
  }, [slug, staticError, staticAllCategories]);

  return { errorRecord, allCategories, loading };
}
