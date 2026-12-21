'use client';

import React, { useMemo, useState, useRef, useEffect } from 'react';
import {
  Sun,
  Moon,
  CodeXml,
  Search,
  Copy,
  Check,
  Download,
  X,
  Menu,
  Mouse,
  Move3D,
  Tags,
  Blocks,
  FileCheck2,
  ShieldCheck,
  Network,
  Settings2,
  Ban,
  CirclePlus,
  Trash2,
  ClipboardList,
  ArrowDownToLine,
  Pencil,
  Activity,
  SquareTerminal,
  BookOpen,
  List,
  Tag,
  ScrollText,
  Cable,
  RefreshCw,
  Scaling,
  TriangleAlert,
  ChartNoAxesColumn,
} from 'lucide-react';
import Graph from './Graph.jsx';
import { commands } from '@/lib/kubectlDag/commands.js';
import './kubectlGraph.css';

const icons = {
  Tags,
  Blocks,
  FileCheck2,
  ShieldCheck,
  Network,
  Settings2,
  Ban,
  CirclePlus,
  Trash2,
  ClipboardList,
  ArrowDownToLine,
  Pencil,
  Activity,
  SquareTerminal,
  BookOpen,
  List,
  Tag,
  ScrollText,
  Cable,
  RefreshCw,
  Scaling,
  TriangleAlert,
  ChartNoAxesColumn,
};

function CopyButton({ value, label = '' }) {
  const [done, set] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      const a = document.createElement('textarea');
      a.value = value;
      document.body.append(a);
      a.select();
      document.execCommand('copy');
      a.remove();
    }
    set(true);
    setTimeout(() => set(false), 1600);
  }

  return (
    <button
      type="button"
      className={label ? 'kb-btn kb-primary' : 'kb-copy'}
      title="Copy to clipboard"
      onClick={copy}
    >
      {done ? <Check size={16} /> : <Copy size={16} />}
      {label && (done ? 'Copied' : label)}
    </button>
  );
}

function downloadJson(name, text) {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}

export default function KubectlShowcase({ theme: controlledTheme, onToggleTheme }) {
  const [internalTheme, setInternalTheme] = useState('dark');
  const [data, set] = useState(commands[2]);
  const [q, search] = useState('');
  const [open, menu] = useState(false);
  const [showScenario, setShowScenario] = useState(false);
  const input = useRef(null);

  const theme = controlledTheme || internalTheme;
  const light = theme === 'light';
  const handleToggleTheme = () => {
    if (onToggleTheme) onToggleTheme();
    else setInternalTheme((t) => (t === 'dark' ? 'light' : 'dark'));
  };

  useEffect(() => {
    function keys(e) {
      if (e.key === 'Escape') {
        menu(false);
        setShowScenario(false);
      }
      if (e.key === '/' && !showScenario && document.activeElement !== input.current) {
        e.preventDefault();
        menu(true);
        requestAnimationFrame(() => input.current?.focus());
      }
    }
    window.addEventListener('keydown', keys);
    return () => window.removeEventListener('keydown', keys);
  }, [showScenario]);

  const visible = commands.filter((d) =>
    d.labels[1].includes(q.toLowerCase().replace('kubectl-', 'kubectl ').trim())
  );

  const scenarioJson = useMemo(() => JSON.stringify(data, null, 2), [data]);
  const filename = `kubectl-${data.id}.json`;

  return (
    <div className={'kb-showcase ' + (light ? 'light' : '')}>
      <header>
        <button
          type="button"
          className="kb-mobile"
          title="Browse commands"
          onClick={() => menu(!open)}
        >
          <Menu />
        </button>
        <div className="kb-logo">
          <svg
            width="36"
            height="38"
            viewBox="0 0 36 38"
            fill="none"
            strokeLinejoin="round"
            strokeWidth="3.3"
            stroke="var(--brand)"
          >
            <path d="M18 2L33 10.5V27.5L18 36L3 27.5V10.5Z M3 10.5L18 19L33 10.5 M18 19V36" />
            <path d="M10.5 6.25L25.5 14.75V23.5" />
          </svg>
          KubeGraph
        </div>
        <div className="kb-actions">
          <button
            type="button"
            className="kb-theme"
            title={`Switch to ${light ? 'dark' : 'light'} mode`}
            aria-label={`Switch to ${light ? 'dark' : 'light'} mode`}
            onClick={handleToggleTheme}
          >
            {light ? <Moon /> : <Sun />}
          </button>
          <i />
          <button
            type="button"
            className="kb-btn kb-primary"
            title="Scenario JSON"
            onClick={() => setShowScenario(true)}
          >
            <CodeXml size={18} />
            <span>Scenario</span>
          </button>
        </div>
      </header>
      {open && <div className="kb-shade kb-sidebar-bg" onClick={() => menu(false)} />}
      <aside className={open ? 'open' : ''}>
        <div className="kb-sideTitle">
          Commands <span>{visible.length}</span>
        </div>
        <label className="kb-search">
          <Search size={17} />
          <input
            ref={input}
            value={q}
            placeholder="Search commands..."
            aria-label="Search kubectl commands"
            onChange={(e) => search(e.target.value)}
          />
          {q ? (
            <button type="button" onClick={() => search('')}>
              <X size={16} />
            </button>
          ) : (
            <kbd>/</kbd>
          )}
        </label>
        <nav aria-label="kubectl 3D commands">
          {visible.map((d) => {
            const Icon = icons[d.icon];
            return (
              <button
                type="button"
                key={d.id}
                className={d === data ? 'active' : ''}
                onClick={() => {
                  menu(false);
                  set(d);
                }}
              >
                <Icon size={17} />
                <span>kubectl {d.id}</span>
              </button>
            );
          })}
          {!visible.length && <p>No commands found</p>}
        </nav>
      </aside>
      <main>
        <Graph command={data.id} light={light} />
        <div className="kb-intro">
          <h1>kubectl {data.id}</h1>
          <p>{data.description}</p>
          <div className="kb-snippet">
            <b>$</b>
            <code>{data.example}</code>
            <CopyButton value={data.example} key={data.id} />
          </div>
        </div>
        <footer>
          <Move3D size={15} />
          Drag to rotate <span>·</span>
          <Mouse size={14} />
          Scroll to zoom
        </footer>
      </main>
      {showScenario && (
        <div className="kb-shade" onClick={() => setShowScenario(false)}>
          <section
            className="kb-dialog"
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="kb-row">
              <h2>Scenario JSON</h2>
              <button type="button" title="Close" onClick={() => setShowScenario(false)}>
                <X size={20} />
              </button>
            </div>
            <p>{filename}</p>
            <pre>{scenarioJson}</pre>
            <div className="kb-actions">
              <button
                type="button"
                className="kb-btn"
                onClick={() => downloadJson(filename, scenarioJson)}
              >
                <Download size={16} />
                Download JSON
              </button>
              <CopyButton value={scenarioJson} label="Copy JSON" />
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
