'use client';
import { useState, useEffect, useRef, useCallback } from 'react';
import Card from '@/components/ui/Card.jsx';
import Badge from '@/components/ui/Badge.jsx';
import { getNote, saveNote } from '@/lib/db/user-data.js';

function formatSavedTime(date) {
  if (!date) return '';
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export default function NoteEditor({ commandSlug }) {
  const [noteText, setNoteText] = useState('');
  const [saveState, setSaveState] = useState('idle'); // 'idle' | 'dirty' | 'saving' | 'saved' | 'error'
  const [savedAt, setSavedAt] = useState(null);
  const lastSavedTextRef = useRef('');
  const timerRef = useRef(null);

  useEffect(() => {
    let mounted = true;
    async function load() {
      if (!commandSlug) return;
      const text = (await getNote(commandSlug)) || '';
      if (mounted) {
        setNoteText(text);
        lastSavedTextRef.current = text;
        setSaveState(text ? 'saved' : 'idle');
      }
    }
    load();
    return () => {
      mounted = false;
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [commandSlug]);

  const persistNote = useCallback(
    async (value) => {
      if (!commandSlug) return;
      if (value === lastSavedTextRef.current) {
        setSaveState(value.trim() ? 'saved' : 'idle');
        return;
      }
      setSaveState('saving');
      try {
        await saveNote(commandSlug, value);
        lastSavedTextRef.current = value;
        setSavedAt(new Date());
        setSaveState(value.trim() ? 'saved' : 'idle');
      } catch {
        setSaveState('error');
      }
    },
    [commandSlug]
  );

  const handleChange = (e) => {
    const next = e.target.value;
    setNoteText(next);
    setSaveState('dirty');
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      persistNote(next);
    }, 600);
  };

  const handleManualSave = () => {
    if (timerRef.current) clearTimeout(timerRef.current);
    persistNote(noteText);
  };

  const statusBadge = (() => {
    if (saveState === 'saving') return <Badge variant="accent">Saving...</Badge>;
    if (saveState === 'dirty') return <Badge variant="intermediate">Unsaved edits</Badge>;
    if (saveState === 'error') return <Badge variant="advanced">Save failed</Badge>;
    if (saveState === 'saved') {
      return (
        <Badge variant="beginner">
          Saved{savedAt ? ` · ${formatSavedTime(savedAt)}` : ' locally'}
        </Badge>
      );
    }
    return <Badge>Plain text · ADR-010</Badge>;
  })();

  return (
    <Card className="p-4 sm:p-5 mt-6">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
        <div className="flex items-center gap-2">
          <h3 className="text-[14px] font-medium text-text-primary m-0">Personal Notes</h3>
          <span className="text-[11.5px] font-mono text-text-muted">(Plain Text Only)</span>
        </div>
        <div aria-live="polite">{statusBadge}</div>
      </div>

      {/* ADR-010: Plain text textarea only — no HTML/Markdown rendering */}
      <textarea
        id="command-note-textarea"
        value={noteText}
        onChange={handleChange}
        onBlur={() => {
          if (noteText !== lastSavedTextRef.current) {
            if (timerRef.current) clearTimeout(timerRef.current);
            persistNote(noteText);
          }
        }}
        maxLength={10000}
        placeholder="Add personal notes, command flags, or plain-text cheat sheets (autosaves locally)..."
        rows={4}
        className="w-full bg-recessed text-text-primary border border-border-subtle focus:border-accent-primary focus:outline-none focus:ring-2 focus:ring-accent-primary/40 rounded-[var(--radius-sm)] p-3 font-mono text-[13px] leading-relaxed resize-y box-border"
      />

      <div className="flex items-center justify-between gap-2 mt-2.5">
        <span className="text-[11.5px] font-mono text-text-muted">
          {noteText.length} chars · Offline autosave
        </span>
        <button
          type="button"
          onClick={handleManualSave}
          disabled={saveState === 'saving'}
          className="ca-press min-h-[38px] px-3.5 py-1.5 rounded-[var(--radius-sm)] bg-recessed border border-border-subtle hover:bg-hover hover:border-border-section text-[12.5px] font-medium text-accent-primary cursor-pointer disabled:opacity-60"
        >
          {saveState === 'saving' ? 'Saving...' : 'Save Now'}
        </button>
      </div>
    </Card>
  );
}
