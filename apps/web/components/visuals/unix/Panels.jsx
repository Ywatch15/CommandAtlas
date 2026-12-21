'use client';

import { useState } from 'react';
import {
  Search,
  Sun,
  Moon,
  Plus,
  Minus,
  RotateCcw,
  Orbit,
  Waves,
  ArrowDownToLine,
  Box,
  X,
  Copy,
  Check,
  Sparkles,
  Info,
  ChevronRight,
  Eye,
  EyeOff,
} from 'lucide-react';
import {
  CATEGORIES,
  COMMANDS,
  ROOT_COLOR,
  ROOT_ID,
  ROOT_NODE_META,
  categoryById,
  commandById,
} from '@/lib/unixDag/data.js';
import { GENERATION_PROMPT } from '@/lib/unixDag/prompt.js';

const ICON = { size: 18, strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round' };

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  }
}

function CopyButton({ text, label = 'Copy' }) {
  const [done, setDone] = useState(false);
  return (
    <button
      className="ldag-btn ldag-btn-sm"
      onClick={async () => {
        if (await copyText(text)) {
          setDone(true);
          setTimeout(() => setDone(false), 1400);
        }
      }}
    >
      {done ? <Check size={15} strokeWidth={2} /> : <Copy size={15} strokeWidth={1.8} />}
      {done ? 'Copied' : label}
    </button>
  );
}

export function TitleCard({ shown, total }) {
  return (
    <div className="ldag-panel ldag-title">
      <div className="ldag-title-icon">
        <Box {...ICON} />
      </div>
      <div>
        <div className="ldag-title-h">Unix Commands · 3D DAG</div>
        <div className="ldag-title-s">
          {shown} of {total} commands · drag to orbit
        </div>
      </div>
    </div>
  );
}

export function SearchBar({ value, onChange, inputRef, matches }) {
  return (
    <div className="ldag-panel ldag-search">
      <Search {...ICON} className="ldag-muted" />
      <input
        ref={inputRef}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Search commands…"
        spellCheck={false}
      />
      {value ? (
        <>
          <span className="ldag-kbd">{matches}</span>
          <button className="ldag-icon-btn" onClick={() => onChange('')} aria-label="Clear">
            <X size={16} strokeWidth={1.8} />
          </button>
        </>
      ) : (
        <span className="ldag-kbd">/</span>
      )}
    </div>
  );
}

export function ThemeToggle({ theme, onToggle, onPrompt }) {
  return (
    <div className="ldag-panel ldag-topright">
      <button className="ldag-btn" onClick={onPrompt}>
        <Sparkles size={17} strokeWidth={1.8} /> Prompt
      </button>
      <div className="ldag-seg" role="group" aria-label="Theme">
        <button
          className={theme === 'dark' ? 'on' : ''}
          onClick={() => theme !== 'dark' && onToggle()}
          aria-label="Dark theme"
        >
          <Moon size={17} strokeWidth={1.8} />
        </button>
        <button
          className={theme === 'light' ? 'on' : ''}
          onClick={() => theme !== 'light' && onToggle()}
          aria-label="Light theme"
        >
          <Sun size={17} strokeWidth={1.8} />
        </button>
      </div>
    </div>
  );
}

export function FilterPanel({ theme, hidden, onToggle, onAll }) {
  return (
    <div className="ldag-panel ldag-filters">
      <div className="ldag-panel-h">
        <span>Categories</span>
        <button className="ldag-link" onClick={onAll}>
          {hidden.size ? 'Show all' : ''}
        </button>
      </div>
      {CATEGORIES.map((c) => {
        const off = hidden.has(c.id);
        const n = COMMANDS.filter((x) => x.cat === c.id).length;
        const Icon = c.icon;
        return (
          <button
            key={c.id}
            className={`ldag-chip ${off ? 'off' : ''}`}
            style={{ '--c': c[theme] }}
            onClick={() => onToggle(c.id)}
          >
            <span className="ldag-chip-ico">
              <Icon size={17} strokeWidth={1.8} />
            </span>
            <span className="ldag-chip-t">{c.label}</span>
            <span className="ldag-chip-n">{n}</span>
            {off ? <EyeOff size={15} strokeWidth={1.8} /> : <Eye size={15} strokeWidth={1.8} />}
          </button>
        );
      })}
      <div className="ldag-note">
        <Info size={14} strokeWidth={1.8} />
        Edges show classification, not execution order or a real dependency graph.
      </div>
    </div>
  );
}

export function Controls({ autoRotate, flow, onZoom, onReset, onAuto, onFlow, onView }) {
  return (
    <div className="ldag-panel ldag-controls">
      <button className="ldag-icon-btn" onClick={() => onZoom(1.2)} title="Zoom in">
        <Plus {...ICON} />
      </button>
      <button className="ldag-icon-btn" onClick={() => onZoom(1 / 1.2)} title="Zoom out">
        <Minus {...ICON} />
      </button>
      <span className="ldag-sep" />
      <button className="ldag-icon-btn" onClick={() => onView('iso')} title="Isometric view">
        <Box {...ICON} />
      </button>
      <button className="ldag-icon-btn" onClick={() => onView('top')} title="Top-down view">
        <ArrowDownToLine {...ICON} />
      </button>
      <span className="ldag-sep" />
      <button
        className={`ldag-icon-btn ${autoRotate ? 'on' : ''}`}
        onClick={onAuto}
        title="Auto-rotate"
      >
        <Orbit {...ICON} />
      </button>
      <button
        className={`ldag-icon-btn ${flow ? 'on' : ''}`}
        onClick={onFlow}
        title="Flowing particles"
      >
        <Waves {...ICON} />
      </button>
      <button className="ldag-icon-btn" onClick={onReset} title="Reset camera">
        <RotateCcw {...ICON} />
      </button>
    </div>
  );
}

export function DetailsPanel({ nodeId, theme, onSelect, onClose }) {
  if (!nodeId) return null;
  const isRoot = nodeId === ROOT_ID;
  const isCat = nodeId.startsWith('cat:');
  const cmd = commandById[nodeId];
  const cat = isCat ? categoryById[nodeId.slice(4)] : cmd ? categoryById[cmd.cat] : null;
  const color = cat ? cat[theme] : ROOT_COLOR[theme];
  const Icon = isRoot ? ROOT_NODE_META.icon : isCat ? cat.icon : cmd.icon;
  const title = isRoot ? 'unix' : isCat ? cat.label : cmd.id;

  const path = [
    { id: ROOT_ID, label: 'unix' },
    ...(cat ? [{ id: `cat:${cat.id}`, label: cat.short.toLowerCase() }] : []),
    ...(cmd ? [{ id: cmd.id, label: cmd.id }] : []),
  ];
  const kids = isRoot
    ? CATEGORIES.map((c) => ({ id: `cat:${c.id}`, label: c.short.toLowerCase(), color: c[theme] }))
    : isCat
      ? COMMANDS.filter((c) => c.cat === cat.id).map((c) => ({ id: c.id, label: c.id, color }))
      : COMMANDS.filter((c) => c.cat === cmd.cat && c.id !== cmd.id).map((c) => ({
          id: c.id,
          label: c.id,
          color,
        }));
  const kidsTitle = isRoot ? 'Categories' : isCat ? 'Commands' : 'Siblings';

  return (
    <div className="ldag-panel ldag-details" style={{ '--c': color }}>
      <div className="ldag-d-head">
        <div className="ldag-d-ico">
          <Icon size={26} strokeWidth={1.7} />
        </div>
        <div className="ldag-d-title">
          <div className={isCat || isRoot ? '' : 'ldag-mono'}>{title}</div>
          <small>{isRoot ? 'Root node' : isCat ? 'Category' : cat.label}</small>
        </div>
        <button className="ldag-icon-btn" onClick={onClose} aria-label="Close">
          <X size={17} strokeWidth={1.8} />
        </button>
      </div>

      <p className="ldag-d-p">
        {isRoot ? ROOT_NODE_META.summary : isCat ? cat.blurb : cmd.summary}
      </p>

      <div className="ldag-path">
        {path.map((p, i) => (
          <span key={p.id} className="ldag-path-i">
            {i > 0 && <ChevronRight size={14} strokeWidth={1.8} />}
            <button className={p.id === nodeId ? 'on' : ''} onClick={() => onSelect(p.id)}>
              {p.label}
            </button>
          </span>
        ))}
      </div>

      {cmd && (
        <>
          <div className="ldag-d-label">Example</div>
          <div className="ldag-code">
            <code>{cmd.example}</code>
            <CopyButton text={cmd.example} />
          </div>
          <div className="ldag-d-label">Common flags</div>
          <div className="ldag-flags">
            {cmd.flags.map((f) => (
              <span key={f}>{f}</span>
            ))}
          </div>
        </>
      )}

      <div className="ldag-d-label">{kidsTitle}</div>
      <div className="ldag-kids">
        {kids.map((k) => (
          <button key={k.id} style={{ '--c': k.color }} onClick={() => onSelect(k.id)}>
            {k.label}
          </button>
        ))}
      </div>
    </div>
  );
}

export function PromptModal({ onClose }) {
  return (
    <div className="ldag-modal-bg" onClick={onClose}>
      <div className="ldag-panel ldag-modal" onClick={(e) => e.stopPropagation()}>
        <div className="ldag-modal-h">
          <div>
            <div className="ldag-title-h">Generation prompt</div>
            <div className="ldag-title-s">Paste into your AI tool to regenerate this graph</div>
          </div>
          <div className="ldag-row">
            <CopyButton text={GENERATION_PROMPT} label="Copy prompt" />
            <button className="ldag-icon-btn" onClick={onClose} aria-label="Close">
              <X size={17} strokeWidth={1.8} />
            </button>
          </div>
        </div>
        <pre className="ldag-pre">{GENERATION_PROMPT}</pre>
      </div>
    </div>
  );
}
