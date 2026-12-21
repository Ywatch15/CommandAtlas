'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  Layers,
  Search,
  Sun,
  Moon,
  X,
  ChevronDown,
  Copy,
  Check,
  Mouse,
  Move,
  MousePointer2,
  Terminal,
} from 'lucide-react';
import { groups } from '@/lib/storageDag/commands.js';
import Graph from './Graph.jsx';
import './atlas.css';

const commands = groups.flatMap(([group, , color, rows], g) =>
  rows.map(([name, , info, sample]) => ({
    group,
    color,
    g,
    name,
    info,
    sample,
  }))
);

function Copier({ text }) {
  const [done, set] = useState(false);
  return (
    <button
      type="button"
      className="copy"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
        } catch {
          const el = document.createElement('textarea');
          el.value = text;
          document.body.appendChild(el);
          el.select();
          document.execCommand('copy');
          el.remove();
        }
        set(true);
        setTimeout(() => set(false), 1600);
      }}
    >
      {done ? <Check /> : <Copy />}
      {done ? 'Copied' : 'Copy'}
    </button>
  );
}

export default function StorageAtlas({ theme: controlledTheme, onToggleTheme }) {
  const [internalLight, setInternalLight] = useState(false);
  const [filter, F] = useState(-1);
  const [menu, M] = useState('');
  const [q, Q] = useState('');
  const [detail, S] = useState(null);
  const input = useRef(null);

  const light = controlledTheme ? controlledTheme === 'light' : internalLight;
  const setLight = (nextLight) => {
    if (onToggleTheme) {
      if (nextLight !== light) onToggleTheme();
    } else {
      setInternalLight(nextLight);
    }
  };

  const results = commands.filter((c) => c.name.includes(q.toLowerCase().trim()));

  useEffect(() => {
    function key(e) {
      if (e.key === 'Escape') {
        M('');
        S(null);
        input.current?.blur();
      }
      if (e.key === '/' && document.activeElement !== input.current) {
        e.preventDefault();
        input.current?.focus();
      }
    }
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, []);

  function choose(n) {
    const cmd = commands.find((c) => c.name === n.name);
    S(cmd || null);
    if (!cmd || (filter !== -1 && filter !== cmd.g)) F(n.g ?? -1);
    M('');
    Q('');
    input.current?.blur();
  }

  return (
    <div
      className={`atlas ${light ? 'light' : ''}`}
      onPointerDown={(e) => {
        if (!e.target.closest('.popup')) M('');
      }}
    >
      <header>
        <div className="brand">
          <Layers size={28} strokeWidth={2.4} />
          Files &amp; Storage Atlas
        </div>
        <div className="search popup">
          <Search />
          <input
            aria-label="Search storage commands"
            ref={input}
            placeholder="Search commands..."
            value={q}
            onFocus={() => M('search')}
            onClick={() => M('search')}
            onChange={(e) => {
              Q(e.target.value);
              M('search');
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && results.length) choose(results[0]);
            }}
          />
          {q ? (
            <button
              type="button"
              aria-label="Clear"
              onClick={() => {
                Q('');
                input.current?.focus();
              }}
            >
              <X />
            </button>
          ) : (
            <kbd>/</kbd>
          )}
          {menu === 'search' && (
            <div className="dropdown panel">
              {results.map((c) => (
                <button type="button" key={c.name} onClick={() => choose(c)}>
                  <i style={{ background: c.color }} />
                  {c.name}
                  <small>{c.group}</small>
                </button>
              ))}
              {!results.length && <p>No matching commands</p>}
            </div>
          )}
        </div>
        <div className="right">
          <div className="themes">
            {[Sun, Moon].map((I, i) => (
              <button
                type="button"
                key={i}
                aria-label={i ? 'Dark theme' : 'Light theme'}
                aria-pressed={light === !i}
                onClick={() => setLight(!i)}
              >
                <I />
              </button>
            ))}
          </div>
        </div>
      </header>
      <main>
        <Graph light={light} filter={filter} choose={choose} selected={detail?.name} />
        <div className="heading">
          <h1>Linux Commands</h1>
          <div>
            28 commands <b>·</b> 4 categories
          </div>
        </div>
        <div className="filter popup">
          <button
            type="button"
            className="panel"
            onClick={() => M(menu === 'filters' ? '' : 'filters')}
          >
            {filter === -1 ? <Layers /> : <i style={{ background: groups[filter][2] }} />}
            {groups[filter]?.[0] || 'All categories'}
            <ChevronDown size={15} />
          </button>
          {menu === 'filters' && (
            <div className="dropdown panel">
              {[['All categories'], ...groups].map(([name, , color], i) => (
                <button
                  type="button"
                  key={name}
                  onClick={() => {
                    F(i - 1);
                    M('');
                    S(null);
                  }}
                >
                  <i style={{ background: color || 'var(--muted)' }} />
                  {name}
                  {filter === i - 1 && <Check />}
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="hints">
          <span>
            <MousePointer2 />
            Drag to rotate
          </span>
          <span>
            <Mouse />
            Scroll to zoom
          </span>
          <span>
            <Move />
            Shift + drag to pan
          </span>
        </div>
        {detail && (
          <aside className="panel">
            <button
              type="button"
              aria-label="Close details"
              className="close"
              onClick={() => S(null)}
            >
              <X />
            </button>
            <small>
              <i style={{ background: detail.color }} />
              {detail.group}
            </small>
            <h2>
              <Terminal />
              {detail.name}
            </h2>
            <p>{detail.info}</p>
            <div className="sample">
              Example
              <Copier text={detail.sample} />
            </div>
            <pre>{detail.sample}</pre>
          </aside>
        )}
      </main>
    </div>
  );
}
