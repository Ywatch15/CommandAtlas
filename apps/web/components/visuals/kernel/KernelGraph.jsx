'use client';

import React, { useMemo, useState, useEffect, useRef } from 'react';
import {
  Box,
  ChevronDown,
  Search,
  BookOpen,
  CodeXml,
  X,
  SlidersHorizontal,
  Mouse,
  Move,
  Check,
  Square,
  Layers3,
  Download,
} from 'lucide-react';
import { tools, groups, colors, edges } from '@/lib/kernelDag/tools.js';
import ToolCard, { Badge, CopyButton } from './ToolCard.jsx';
import Graph from './Graph.jsx';
import './kernelGraph.css';

function downloadJson(name, text) {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}

export default function KernelGraph({ theme = 'dark' }) {
  const isDark = theme !== 'light';
  const [selected, S] = useState(0);
  const [flat, F] = useState(false);
  const [hidden, H] = useState([]);
  const [menu, M] = useState('');
  const [query, Q] = useState('');
  const [reset, R] = useState(0);
  const [mobile, B] = useState(false);
  const input = useRef();

  const results = tools.filter((t) => t.name.includes(query.trim().toLowerCase()));

  function select(i, focus = false) {
    S(i);
    B(true);
    H((h) => h.filter((g) => g !== tools[i].group));
    M('');
    Q('');
    if (focus) R((v) => v + 1);
    input.current?.blur();
  }

  function close() {
    S(null);
    B(false);
  }

  useEffect(() => {
    function key(e) {
      if (e.key === 'Escape') {
        M('');
        input.current?.blur();
      }
      if (e.key === '/' && document.activeElement !== input.current) {
        e.preventDefault();
        input.current?.focus();
        M('search');
      }
    }
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, []);

  function toggle(g) {
    if (selected !== null && tools[selected].group === g) close();
    H(hidden.includes(g) ? hidden.filter((v) => v !== g) : [...hidden, g]);
  }

  const shown = (t) => !hidden.includes(t.group);

  const scenarioJson = useMemo(() => {
    const t = selected !== null ? tools[selected] : null;
    if (t) {
      return JSON.stringify(
        {
          name: t.name,
          category: t.category,
          description: t.description,
          command: t.command,
          caption: t.caption,
          edges: edges
            .filter(([a, b]) => a === selected || b === selected)
            .map(([a, b, label]) => ({ from: tools[a].name, to: tools[b].name, label })),
        },
        null,
        2
      );
    }
    return JSON.stringify(
      {
        groups,
        tools: tools.map(({ name, category, description, command, caption }) => ({
          name,
          category,
          description,
          command,
          caption,
        })),
        edges: edges.map(([a, b, label]) => ({ from: tools[a].name, to: tools[b].name, label })),
      },
      null,
      2
    );
  }, [selected]);

  const filename = selected !== null ? `${tools[selected].name}.json` : 'kernel-dag.json';

  return (
    <div
      className={`kg ${isDark ? 'kg-dark' : ''}`}
      onPointerDown={(e) => {
        if (!e.target.closest('.dropdown,.popup')) M('');
      }}
    >
      <header>
        <div className="brand">
          <span>
            <Layers3 />
          </span>
          KernelGraph
        </div>
        <div className="search dropdown">
          <Search />
          <input
            ref={input}
            placeholder="Search tools..."
            aria-label="Search kernel tools"
            value={query}
            onChange={(e) => {
              Q(e.target.value);
              M('search');
            }}
            onFocus={() => M('search')}
            onClick={() => M('search')}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && results.length) select(tools.indexOf(results[0]), true);
            }}
          />
          <kbd>/</kbd>
          {menu === 'search' && (
            <div className="options surface">
              {results.map((t) => (
                <button type="button" key={t.name} onClick={() => select(tools.indexOf(t), true)}>
                  <Badge tool={t} />
                  {t.name}
                </button>
              ))}
              {!results.length && <p style={{ margin: '8px 10px' }}>No matching tools</p>}
            </div>
          )}
        </div>
        <div className="actions">
          <button type="button" title="Guide" onClick={() => M('guide')}>
            <BookOpen />
            <span>Guide</span>
          </button>
          <button type="button" className="primary" onClick={() => M('code')}>
            <CodeXml />
            <span>Scenario</span>
          </button>
        </div>
      </header>
      <main>
        <section className="viewport">
          <div className="toolbar">
            <div className="dropdown">
              <button
                type="button"
                className="surface"
                onClick={() => M(menu === 'mode' ? '' : 'mode')}
              >
                {flat ? <Square /> : <Box />}
                {flat ? '2D' : '3D'} View
                <ChevronDown />
              </button>
              {menu === 'mode' && (
                <div className="options surface">
                  {['3D', '2D'].map((v, j) => (
                    <button
                      type="button"
                      key={v}
                      onClick={() => {
                        F(!!j);
                        M('');
                      }}
                    >
                      {v} View{flat === !!j && <Check />}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div className="dropdown">
              <button
                type="button"
                className="surface"
                onClick={() => M(menu === 'filter' ? '' : 'filter')}
              >
                <SlidersHorizontal />
                Filters{hidden.length > 0 && ` (${hidden.length})`}
              </button>
              {menu === 'filter' && (
                <div className="options surface">
                  {groups.map((v, g) => (
                    <button type="button" key={g} onClick={() => toggle(g)}>
                      <span className="dot" style={{ background: colors[g] }} />
                      {v}
                      {!hidden.includes(g) && <Check />}
                    </button>
                  ))}
                  <button type="button" onClick={() => H([])}>
                    Show all
                  </button>
                </div>
              )}
            </div>
            <span className="count">
              {tools.filter(shown).length} nodes <b>·</b>{' '}
              {edges.filter(([a, b]) => shown(tools[a]) && shown(tools[b])).length} edges
            </span>
          </div>
          <Graph
            selected={selected}
            onSelect={select}
            flat={flat}
            hidden={hidden}
            resetKey={reset}
            isDark={isDark}
          />
          {hidden.length === groups.length && (
            <button type="button" className="surface restore" onClick={() => H([])}>
              Show all tools
            </button>
          )}
          <div className="legend surface">
            {groups.map((v, g) => (
              <button
                type="button"
                key={g}
                style={{ opacity: hidden.includes(g) ? 0.4 : 1 }}
                onClick={() => toggle(g)}
              >
                <span className="dot" style={{ background: colors[g] }} />
                {v}
              </button>
            ))}
          </div>
          <div className="hints">
            <Move />
            Drag to {flat ? 'pan' : 'rotate'} <i />
            <Mouse />
            Scroll to zoom
          </div>
        </section>
        {selected !== null && (
          <div className={'inspector ' + (mobile ? 'opened' : '')}>
            <ToolCard
              name={tools[selected].name}
              onSelect={select}
              onClose={close}
              onCode={() => M('code')}
            />
          </div>
        )}
      </main>
      {(menu === 'guide' || menu === 'code') && (
        <div className="overlay">
          <div className="popup surface" role="dialog" aria-modal="true">
            <button type="button" className="dismiss" title="Close" onClick={() => M('')}>
              <X />
            </button>
            {menu === 'guide' ? (
              <>
                <h2>Explore the kernel graph</h2>
                <p>
                  This directed acyclic graph maps Linux kernel module utilities by suite membership
                  and example workflows, not mandatory execution order.
                </p>
                <h3>Navigate</h3>
                <p>
                  Drag to rotate the 3D view. Shift-drag to pan, or drag normally in 2D. Scroll or
                  use + and − to zoom. Search with / to reset the view and find a tool.
                </p>
                <h3>Read the arrows</h3>
                <p>
                  kmod points to its six utilities. depmod supplies dependency information for
                  modprobe and initramfs builds. A module loaded via modprobe may expose settings to
                  sysctl.
                </p>
              </>
            ) : (
              <>
                <h2>Scenario JSON</h2>
                <p>{filename}</p>
                <div className="filebar">
                  <CopyButton text={scenarioJson} label="Copy JSON" />
                  <button
                    type="button"
                    className="primary"
                    onClick={() => downloadJson(filename, scenarioJson)}
                  >
                    <Download />
                    Download JSON
                  </button>
                </div>
                <pre>{scenarioJson}</pre>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
