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
import SegmentedControl from '@/components/ui/SegmentedControl.jsx';
import {
  DEFAULT_DISPLAY_PREFS,
  DISPLAY_PREFS_EVENT,
  loadDisplayPrefs,
  saveDisplayPrefs,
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

  const updatePref = async (patch) => {
    const next = await saveDisplayPrefs({ ...prefs, ...patch });
    setPrefs(next);
  };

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
            aria-label="Reading & display preferences"
            title="Display preferences"
            className="ca-press inline-flex items-center justify-center gap-1.5 min-h-[36px] min-w-[36px] px-2.5 rounded-[var(--radius-sm)] bg-recessed border border-border-subtle hover:border-border-section hover:bg-hover text-[12.5px] font-medium text-text-secondary hover:text-text-primary cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary"
          >
            <span className="font-serif text-[13px] font-semibold tracking-tight text-accent-primary">
              Aa
            </span>
            <span className="hidden xl:inline">Display</span>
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

        <div className="flex flex-col gap-6 mt-2">
          {/* Text Size */}
          <div className="flex flex-col gap-2">
            <span className="text-[12px] font-semibold uppercase tracking-wider text-text-muted">
              Text Size
            </span>
            <SegmentedControl
              value={prefs.textSize}
              onChange={(textSize) => updatePref({ textSize })}
              ariaLabel="Text size"
              className="w-full"
              options={[
                { value: 'sm', label: 'S' },
                { value: 'md', label: 'M' },
                { value: 'lg', label: 'L' },
                { value: 'xl', label: 'XL' },
              ]}
            />
          </div>

          {/* Density */}
          <div className="flex flex-col gap-2">
            <span className="text-[12px] font-semibold uppercase tracking-wider text-text-muted">
              Density
            </span>
            <SegmentedControl
              value={prefs.density}
              onChange={(density) => updatePref({ density })}
              ariaLabel="Layout density"
              className="w-full"
              options={[
                { value: 'comfortable', label: 'Comfortable' },
                { value: 'compact', label: 'Compact' },
              ]}
            />
          </div>

          {/* Toggles */}
          <div className="flex flex-col gap-3 pt-2 border-t border-border-subtle">
            <label className="flex items-center justify-between gap-3 min-h-[44px] cursor-pointer">
              <div>
                <div className="text-[13.5px] font-medium text-text-primary">Reduced Motion</div>
                <div className="text-[12px] text-text-muted">
                  Make transitions and reveals instant
                </div>
              </div>
              <input
                type="checkbox"
                checked={prefs.reducedMotion}
                onChange={(e) => updatePref({ reducedMotion: e.target.checked })}
                className="w-4 h-4 accent-[var(--accent-primary)] cursor-pointer"
              />
            </label>

            <label className="flex items-center justify-between gap-3 min-h-[44px] cursor-pointer">
              <div>
                <div className="text-[13.5px] font-medium text-text-primary">
                  High-Contrast Mode
                </div>
                <div className="text-[12px] text-text-muted">
                  Stronger text legibility and crisp borders
                </div>
              </div>
              <input
                type="checkbox"
                checked={prefs.highContrast}
                onChange={(e) => updatePref({ highContrast: e.target.checked })}
                className="w-4 h-4 accent-[var(--accent-primary)] cursor-pointer"
              />
            </label>
          </div>

          <button
            type="button"
            onClick={() => updatePref(DEFAULT_DISPLAY_PREFS)}
            className="ca-press min-h-[44px] sm:min-h-[36px] px-3 py-1.5 rounded-[var(--radius-sm)] bg-recessed border border-border-subtle hover:border-border-section text-[12.5px] font-medium text-text-secondary hover:text-text-primary cursor-pointer"
          >
            Reset to Defaults
          </button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
