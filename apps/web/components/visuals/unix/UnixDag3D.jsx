'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import './dag.css';
import DagScene from './DagScene.jsx';
import {
  TitleCard,
  SearchBar,
  ThemeToggle,
  FilterPanel,
  Controls,
  DetailsPanel,
  PromptModal,
} from './Panels.jsx';
import { buildGraph, COMMANDS, CATEGORIES, ROOT_ID, categoryById } from '@/lib/unixDag/data.js';
import { clamp } from '@/lib/unixDag/math.js';

const HOME = { yaw: 0.6, pitch: 0.85, zoom: 1, panX: 0, panY: 0 };

/**
 * Self-contained 3D DAG showcase.
 * <UnixDag3D defaultTheme="dark" />           – uncontrolled theme
 * <UnixDag3D theme={t} onThemeChange={setT}/> – controlled theme
 */
export default function UnixDag3D({
  defaultTheme = 'dark',
  theme: themeProp,
  onToggleTheme,
  onThemeChange,
  className = '',
}) {
  const [themeState, setThemeState] = useState(defaultTheme);
  const theme = themeProp ?? themeState;
  const toggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    setThemeState(next);
    onToggleTheme?.();
    onThemeChange?.(next);
  };

  const [cam, setCam] = useState(HOME);
  const [autoRotate, setAutoRotate] = useState(true);
  const [flow, setFlow] = useState(true);
  const [query, setQuery] = useState('');
  const [hidden, setHidden] = useState(() => new Set());
  const [selectedId, setSelectedId] = useState(null);
  const [hoveredId, setHoveredId] = useState(null);
  const [showPrompt, setShowPrompt] = useState(false);
  const searchRef = useRef(null);

  const graph = useMemo(buildGraph, []);
  const nodes = useMemo(
    () => graph.nodes.filter((n) => !n.cat || !hidden.has(n.cat)),
    [graph, hidden]
  );
  const edges = useMemo(() => graph.edges.filter((e) => !hidden.has(e.cat)), [graph, hidden]);

  // search -> set of ids that stay lit
  const { matchIds, matchCount } = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return { matchIds: null, matchCount: 0 };
    const ids = new Set([ROOT_ID]);
    let count = 0;
    for (const c of COMMANDS) {
      const hay = `${c.id} ${c.summary} ${categoryById[c.cat].label}`.toLowerCase();
      if (hay.includes(q) && !hidden.has(c.cat)) {
        ids.add(c.id);
        ids.add(`cat:${c.cat}`);
        count++;
      }
    }
    return { matchIds: ids, matchCount: count };
  }, [query, hidden]);

  const select = useCallback((id) => {
    setSelectedId(id);
    if (id) setAutoRotate(false);
  }, []);

  const toggleCat = (id) =>
    setHidden((h) => {
      const n = new Set(h);
      n.has(id) ? n.delete(id) : n.add(id);
      if (
        selectedId &&
        (selectedId === `cat:${id}` || COMMANDS.find((c) => c.id === selectedId)?.cat === id)
      )
        setSelectedId(null);
      return n;
    });

  // keyboard: "/" focuses search, Esc clears
  useEffect(() => {
    const onKey = (e) => {
      const typing = ['INPUT', 'TEXTAREA'].includes(document.activeElement?.tagName);
      if (e.key === '/' && !typing) {
        e.preventDefault();
        searchRef.current?.focus();
      }
      if (e.key === 'Escape') {
        if (showPrompt) setShowPrompt(false);
        else if (query) setQuery('');
        else setSelectedId(null);
        if (typing) document.activeElement.blur();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [query, showPrompt]);

  const shown = COMMANDS.filter((c) => !hidden.has(c.cat)).length;

  return (
    <div className={`ldag ${className}`} data-theme={theme}>
      <div className="ldag-bg" />
      <DagScene
        theme={theme}
        nodes={nodes}
        edges={edges}
        cam={cam}
        setCam={setCam}
        autoRotate={autoRotate}
        flow={flow}
        selectedId={selectedId}
        hoveredId={hoveredId}
        onHover={setHoveredId}
        onSelect={select}
        matchIds={matchIds}
      />

      <div className="ldag-ui">
        <TitleCard shown={shown} total={COMMANDS.length} />
        <SearchBar value={query} onChange={setQuery} inputRef={searchRef} matches={matchCount} />
        <ThemeToggle theme={theme} onToggle={toggleTheme} onPrompt={() => setShowPrompt(true)} />
        <FilterPanel
          theme={theme}
          hidden={hidden}
          onToggle={toggleCat}
          onAll={() => setHidden(new Set())}
        />
        <DetailsPanel
          nodeId={selectedId}
          theme={theme}
          onSelect={select}
          onClose={() => setSelectedId(null)}
        />
        <Controls
          autoRotate={autoRotate}
          flow={flow}
          onZoom={(f) => setCam((c) => ({ ...c, zoom: clamp(c.zoom * f, 0.45, 3.2) }))}
          onReset={() => setCam(HOME)}
          onAuto={() => setAutoRotate((v) => !v)}
          onFlow={() => setFlow((v) => !v)}
          onView={(v) =>
            setCam((c) =>
              v === 'top' ? { ...c, pitch: 1.45 } : { ...c, yaw: Math.PI / 4, pitch: 0.62 }
            )
          }
        />
        <div className="ldag-hint">
          Drag: orbit · Shift/right-drag: pan · Scroll: zoom · Click a block for details
        </div>
      </div>

      {showPrompt && <PromptModal onClose={() => setShowPrompt(false)} />}
    </div>
  );
}

export { CATEGORIES };
