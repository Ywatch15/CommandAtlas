'use client';
import { useState, useEffect } from 'react';
import {
  Sheet,
  SheetTrigger,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from '@/components/ui/Sheet.jsx';
import DisplayPrefsControls from './DisplayPrefsControls.jsx';
import {
  DEFAULT_DISPLAY_PREFS,
  DISPLAY_PREFS_EVENT,
  loadDisplayPrefs,
} from '@/lib/displayPrefs.js';

export default function DisplayMenu({ triggerVariant = 'icon' }) {
  const [prefs, setPrefs] = useState(DEFAULT_DISPLAY_PREFS);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    loadDisplayPrefs().then(setPrefs);
    const onExternalUpdate = (e) => {
      if (e.detail) setPrefs(e.detail);
    };
    window.addEventListener(DISPLAY_PREFS_EVENT, onExternalUpdate);
    return () => window.removeEventListener(DISPLAY_PREFS_EVENT, onExternalUpdate);
  }, []);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        {triggerVariant === 'drawer' ? (
          <button
            type="button"
            className="ca-press w-full min-h-[44px] px-4 py-2 rounded-[var(--radius-sm)] bg-elevated border border-border-subtle hover:bg-hover hover:border-border-section text-[13.5px] font-medium text-text-primary flex items-center justify-between cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary"
          >
            <span>Display &amp; Reading</span>
            <span className="font-mono text-[12px] text-accent-primary uppercase">
              {prefs.textSize} · {prefs.density === 'compact' ? 'Compact' : 'Comfy'}
            </span>
          </button>
        ) : (
          <button
            type="button"
            title="Display preferences"
            className="ca-press inline-flex items-center justify-center gap-1.5 min-h-[36px] min-w-[36px] px-2.5 rounded-[var(--radius-sm)] bg-recessed border border-border-subtle hover:border-border-section hover:bg-hover text-[12.5px] font-medium text-text-secondary hover:text-text-primary cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary"
          >
            <span
              aria-hidden="true"
              className="font-serif text-[13px] font-semibold tracking-tight text-accent-primary"
            >
              Aa
            </span>
            <span className="sr-only xl:not-sr-only">Display preferences</span>
          </button>
        )}
      </SheetTrigger>

      <SheetContent side="right">
        <SheetHeader>
          <SheetTitle>Reading &amp; Display</SheetTitle>
          <SheetDescription>
            Stored locally in IndexedDB and applied before first paint.
          </SheetDescription>
        </SheetHeader>

        <div className="mt-2">
          <DisplayPrefsControls onUpdate={setPrefs} />
        </div>
      </SheetContent>
    </Sheet>
  );
}
