import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  isEditableElement,
  matchChordShortcut,
  matchGlobalShortcut,
  nextWrappedIndex,
} from '../lib/hooks/useGlobalKeybindings.js';

describe('Global Keyboard Navigator Helpers', () => {
  it('treats input, textarea, select, and contentEditable targets as editable', () => {
    assert.equal(isEditableElement({ tagName: 'INPUT' }), true);
    assert.equal(isEditableElement({ tagName: 'textarea' }), true);
    assert.equal(isEditableElement({ tagName: 'SELECT' }), true);
    assert.equal(isEditableElement({ tagName: 'DIV', isContentEditable: true }), true);
    assert.equal(
      isEditableElement({
        tagName: 'SPAN',
        closest: (sel) => (sel.includes('contenteditable') ? {} : null),
      }),
      true
    );

    assert.equal(isEditableElement({ tagName: 'BODY' }), false);
    assert.equal(isEditableElement({ tagName: 'BUTTON' }), false);
    assert.equal(isEditableElement(null), false);
  });

  it('maps Cmd/Ctrl+K, /, ?, Esc, j, k, and c accurately while blocking editable inputs', () => {
    // Cmd/Ctrl+K works even inside inputs
    assert.equal(
      matchGlobalShortcut(
        { key: 'k', metaKey: true, ctrlKey: false, altKey: false },
        { tagName: 'INPUT' }
      ),
      'TOGGLE_PALETTE'
    );
    assert.equal(
      matchGlobalShortcut(
        { key: 'K', metaKey: false, ctrlKey: true, altKey: false },
        { tagName: 'BODY' }
      ),
      'TOGGLE_PALETTE'
    );

    // Escape works anywhere
    assert.equal(
      matchGlobalShortcut(
        { key: 'Escape', metaKey: false, ctrlKey: false, altKey: false },
        { tagName: 'INPUT' }
      ),
      'CLOSE_ACTIVE'
    );

    // Single-key shortcuts are suppressed inside editable inputs
    assert.equal(
      matchGlobalShortcut(
        { key: '/', metaKey: false, ctrlKey: false, altKey: false },
        { tagName: 'INPUT' }
      ),
      null
    );
    assert.equal(
      matchGlobalShortcut(
        { key: 'j', metaKey: false, ctrlKey: false, altKey: false },
        { tagName: 'TEXTAREA' }
      ),
      null
    );

    // Single-key shortcuts work when focus is outside inputs
    assert.equal(
      matchGlobalShortcut(
        { key: '/', metaKey: false, ctrlKey: false, altKey: false },
        { tagName: 'BODY' }
      ),
      'OPEN_PALETTE'
    );
    assert.equal(
      matchGlobalShortcut(
        { key: '?', metaKey: false, ctrlKey: false, altKey: false, shiftKey: true },
        { tagName: 'BODY' }
      ),
      'OPEN_SHORTCUTS'
    );
    assert.equal(
      matchGlobalShortcut(
        { key: 'j', metaKey: false, ctrlKey: false, altKey: false },
        { tagName: 'BODY' }
      ),
      'NAV_NEXT'
    );
    assert.equal(
      matchGlobalShortcut(
        { key: 'k', metaKey: false, ctrlKey: false, altKey: false },
        { tagName: 'BODY' }
      ),
      'NAV_PREV'
    );
    assert.equal(
      matchGlobalShortcut(
        { key: 'c', metaKey: false, ctrlKey: false, altKey: false },
        { tagName: 'BODY' }
      ),
      'COPY_SYNTAX'
    );

    // Cmd+C should NOT hijack browser copy!
    assert.equal(
      matchGlobalShortcut(
        { key: 'c', metaKey: true, ctrlKey: false, altKey: false },
        { tagName: 'BODY' }
      ),
      null
    );
    assert.equal(
      matchGlobalShortcut(
        { key: 'c', metaKey: false, ctrlKey: true, altKey: false },
        { tagName: 'BODY' }
      ),
      null
    );
  });

  it('computes bounded/wrapped list indices for j/k navigation', () => {
    assert.equal(nextWrappedIndex(-1, 1, 5), 0);
    assert.equal(nextWrappedIndex(0, 1, 5), 1);
    assert.equal(nextWrappedIndex(4, 1, 5), 0);
    assert.equal(nextWrappedIndex(0, -1, 5), 4);
    assert.equal(nextWrappedIndex(-1, -1, 5), 4);
    assert.equal(nextWrappedIndex(0, 1, 0), -1);
  });

  it('resolves g -> h/c/p/i navigation chords accurately', () => {
    assert.equal(matchChordShortcut('g', 'h'), '/');
    assert.equal(matchChordShortcut('g', 'c'), '/categories');
    assert.equal(matchChordShortcut('g', 'p'), '/practice');
    assert.equal(matchChordShortcut('g', 'i'), '/interview-prep');
    assert.equal(matchChordShortcut('G', 'C'), '/categories');
    assert.equal(matchChordShortcut('g', 'z'), null);
    assert.equal(matchChordShortcut('x', 'h'), null);
  });
});
