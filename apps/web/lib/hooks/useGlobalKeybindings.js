'use client';
import { useEffect, useRef } from 'react';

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
  isEnabled = true,
} = {}) {
  const handlersRef = useRef({});
  handlersRef.current = {
    onTogglePalette,
    onOpenPalette,
    onOpenShortcuts,
    onCloseActive,
    onNavNext,
    onNavPrev,
    onCopySyntax,
  };

  useEffect(() => {
    if (!isEnabled) return undefined;

    const handleKeyDown = (e) => {
      const action = matchGlobalShortcut(e, document.activeElement);
      if (!action) return;

      const h = handlersRef.current;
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
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isEnabled]);
}
