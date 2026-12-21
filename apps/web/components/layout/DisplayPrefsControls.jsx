'use client';
import { useState, useEffect } from 'react';
import SegmentedControl from '@/components/ui/SegmentedControl.jsx';
import {
  DEFAULT_DISPLAY_PREFS,
  DISPLAY_PREFS_EVENT,
  loadDisplayPrefs,
  saveDisplayPrefs,
} from '@/lib/displayPrefs.js';

/**
 * Shared Reading & Display Preference controls synchronized via IndexedDB + CustomEvent.
 */
export default function DisplayPrefsControls({ onUpdate = null }) {
  const [prefs, setPrefs] = useState(DEFAULT_DISPLAY_PREFS);

  useEffect(() => {
    let active = true;
    loadDisplayPrefs().then((loaded) => {
      if (active) setPrefs(loaded);
    });
    const onExternalUpdate = (e) => {
      if (e.detail) setPrefs(e.detail);
    };
    window.addEventListener(DISPLAY_PREFS_EVENT, onExternalUpdate);
    return () => {
      active = false;
      window.removeEventListener(DISPLAY_PREFS_EVENT, onExternalUpdate);
    };
  }, []);

  const updatePref = async (patch) => {
    const next = await saveDisplayPrefs({ ...prefs, ...patch });
    setPrefs(next);
    if (typeof onUpdate === 'function') onUpdate(next);
  };

  return (
    <div className="flex flex-col gap-5">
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

      <div className="flex flex-col gap-2">
        <span className="text-[12px] font-semibold uppercase tracking-wider text-text-muted">
          Effects
        </span>
        <SegmentedControl
          value={prefs.effects}
          onChange={(effects) => updatePref({ effects })}
          ariaLabel="Visual effects"
          className="w-full"
          options={[
            { value: 'full', label: 'Full' },
            { value: 'reduced', label: 'Reduced' },
            { value: 'off', label: 'Off' },
          ]}
        />
      </div>

      <div className="flex flex-col gap-2">
        <span className="text-[12px] font-semibold uppercase tracking-wider text-text-muted">
          Visualizer Renderer
        </span>
        <SegmentedControl
          value={prefs.visualizerRenderer || 'auto'}
          onChange={(visualizerRenderer) => updatePref({ visualizerRenderer })}
          ariaLabel="Visualizer renderer"
          className="w-full"
          options={[
            { value: 'auto', label: 'Auto' },
            { value: '3d', label: '3D' },
            { value: '2d', label: '2D SVG' },
          ]}
        />
      </div>

      <div className="flex flex-col gap-2">
        <span className="text-[12px] font-semibold uppercase tracking-wider text-text-muted">
          Review New Cards / Day
        </span>
        <SegmentedControl
          value={String(prefs.reviewNewLimit ?? 20)}
          onChange={(val) => updatePref({ reviewNewLimit: Number(val) })}
          ariaLabel="Daily new review cards limit"
          className="w-full"
          options={[
            { value: '10', label: '10' },
            { value: '20', label: '20' },
            { value: '30', label: '30' },
            { value: '50', label: '50' },
          ]}
        />
      </div>

      <div className="flex flex-col gap-3 pt-2 border-t border-border-subtle">
        <label className="flex items-center justify-between gap-3 min-h-[44px] cursor-pointer">
          <div>
            <div className="text-[13.5px] font-medium text-text-primary">Reduced Motion</div>
            <div className="text-[12px] text-text-muted">Make transitions and reveals instant</div>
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
            <div className="text-[13.5px] font-medium text-text-primary">High-Contrast Mode</div>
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
  );
}
