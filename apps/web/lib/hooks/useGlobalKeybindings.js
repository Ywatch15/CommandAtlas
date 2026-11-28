'use client';
import { useEffect, useRef } from 'react';

const GO_CHORD_ROUTES = {
  h: '/',
  c: '/categories',
  p: '/practice',
  i: '/interview-prep',
};

/**
 * Returns true when focus is inside an editable form field or contenteditable surface.
 * @param {Element | null} el
 * @returns {boolean}
 */
export function isEditableElement(el) {
  if (!el) return false;
  const tag = (el.tagName || '').toUpperCase();
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
  if (el.isContentEditable) return true;
  if (
    typeof el.closest === 'function' &&
    el.closest('[contenteditable="true"], [contenteditable=""]')
  ) {
    return true;
  }
  return false;
}

/**
 * Resolves a two-key `g -> <key>` navigation chord into a target route path or null.
 * @param {string} prefixKey
 * @param {string} nextKey
 * @returns {string | null}
 */
export function matchChordShortcut(prefixKey, nextKey) {
  if (!prefixKey || !nextKey) return null;
  if (prefixKey.toLowerCase() !== 'g') return null;
  return GO_CHORD_ROUTES[nextKey.toLowerCase()] || null;
}

/**
 * Resolves a KeyboardEvent-like object into a global shortcut action string or null.
 * @param {{ key: string, metaKey?: boolean, ctrlKey?: boolean, altKey?: boolean, shiftKey?: boolean }} event
 * @param {Element | null} activeElement
 * @returns {'TOGGLE_PALETTE' | 'OPEN_PALETTE' | 'OPEN_SHORTCUTS' | 'CLOSE_ACTIVE' | 'NAV_NEXT' | 'NAV_PREV' | 'COPY_SYNTAX' | null}
 */
export function matchGlobalShortcut(event, activeElement) {
  if (!event || !event.key) return null;

  const key = event.key;
  const lowerKey = key.toLowerCase();
  const hasMetaOrCtrl = Boolean(event.metaKey || event.ctrlKey);

  // Cmd/Ctrl+K always toggles Command Palette (even inside inputs)
  if (hasMetaOrCtrl && !event.altKey && lowerKey === 'k') {
    return 'TOGGLE_PALETTE';
  }

  // Escape always closes active overlays
  if (key === 'Escape') {
    return 'CLOSE_ACTIVE';
  }

  // Never hijack typing or standard modifier combos (like Cmd+C / Ctrl+C)
  if (hasMetaOrCtrl || event.altKey) {
    return null;
  }

  if (isEditableElement(activeElement)) {
    return null;
  }

  if (key === '/') return 'OPEN_PALETTE';
  if (key === '?') return 'OPEN_SHORTCUTS';
  if (lowerKey === 'j') return 'NAV_NEXT';
  if (lowerKey === 'k') return 'NAV_PREV';
  if (lowerKey === 'c') return 'COPY_SYNTAX';

  return null;
}

/**
 * Computes the next wrapped index in a list of length `total`.
 * @param {number} currentIndex
 * @param {1 | -1} delta
 * @param {number} total
 * @returns {number}
 */
export function nextWrappedIndex(currentIndex, delta, total) {
  if (!total || total <= 0) return -1;
  if (currentIndex < 0) {
    return delta > 0 ? 0 : total - 1;
  }
  return (currentIndex + delta + total) % total;
}

/**
 * Registers global keyboard shortcuts for CommandAtlas without stale handler closures.
 */
export function useGlobalKeybindings({
  onTogglePalette,
  onOpenPalette,
  onOpenShortcuts,
  onCloseActive,
  onNavNext,
  onNavPrev,
  onCopySyntax,
  onNavigateChord,
  isEnabled = true,
} = {}) {
  const handlersRef = useRef({});
  const chordPrefixRef = useRef(null);
  const chordTimerRef = useRef(null);

  handlersRef.current = {
    onTogglePalette,
    onOpenPalette,
    onOpenShortcuts,
    onCloseActive,
    onNavNext,
    onNavPrev,
    onCopySyntax,
    onNavigateChord,
  };

  useEffect(() => {
    if (!isEnabled) return undefined;

    const clearChord = () => {
      chordPrefixRef.current = null;
      if (chordTimerRef.current) {
        clearTimeout(chordTimerRef.current);
        chordTimerRef.current = null;
      }
    };

    const handleKeyDown = (e) => {
      const h = handlersRef.current;

      // Check active `g` chord second key when handler is registered
      if (
        chordPrefixRef.current === 'g' &&
        !e.metaKey &&
        !e.ctrlKey &&
        !e.altKey &&
        !isEditableElement(document.activeElement)
      ) {
        const chordRoute = matchChordShortcut('g', e.key);
        clearChord();
        if (chordRoute && h.onNavigateChord) {
          e.preventDefault();
          h.onNavigateChord(chordRoute);
          return;
        }
      }

      if (
        h.onNavigateChord &&
        !e.metaKey &&
        !e.ctrlKey &&
        !e.altKey &&
        !e.shiftKey &&
        e.key?.toLowerCase() === 'g' &&
        !isEditableElement(document.activeElement)
      ) {
        chordPrefixRef.current = 'g';
        if (chordTimerRef.current) clearTimeout(chordTimerRef.current);
        chordTimerRef.current = setTimeout(clearChord, 1000);
        return;
      }

      const action = matchGlobalShortcut(e, document.activeElement);
      if (!action) return;

      clearChord();

      if (action === 'TOGGLE_PALETTE' && h.onTogglePalette) {
        e.preventDefault();
        h.onTogglePalette();
      } else if (action === 'OPEN_PALETTE' && h.onOpenPalette) {
        e.preventDefault();
        h.onOpenPalette();
      } else if (action === 'OPEN_SHORTCUTS' && h.onOpenShortcuts) {
        e.preventDefault();
        h.onOpenShortcuts();
      } else if (action === 'CLOSE_ACTIVE' && h.onCloseActive) {
        h.onCloseActive();
      } else if (action === 'NAV_NEXT' && h.onNavNext) {
        e.preventDefault();
        h.onNavNext();
      } else if (action === 'NAV_PREV' && h.onNavPrev) {
        e.preventDefault();
        h.onNavPrev();
      } else if (action === 'COPY_SYNTAX' && h.onCopySyntax) {
        e.preventDefault();
        h.onCopySyntax();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      clearChord();
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isEnabled]);
}
