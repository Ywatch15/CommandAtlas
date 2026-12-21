'use client';

import React, { useState, useEffect, useRef } from 'react';
import {
  Search,
  X,
  Copy,
  Check,
  ArrowRight,
  Waypoints,
  Terminal,
  ChevronRight,
} from 'lucide-react';
import DockerGraph, { Docker } from './DockerGraph.jsx';
import { commands, edges, groups } from '@/lib/dockerDag/commands.js';
import './dockerGraph.css';

function Clipboard({ text, label }) {
  const [done, mark] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const t = document.createElement('textarea');
      document.body.append(t);
      t.value = text;
      t.select();
      document.execCommand('copy');
      t.remove();
    }
    mark(true);
    setTimeout(() => mark(false), 1500);
  }
  return (
    <button type="button" className="dd-copy" onClick={copy} title="Copy to clipboard">
      {done ? <Check /> : <Copy />}
      {label && (done ? 'Copied' : label)}
    </button>
  );
}

const commandById = (id) => commands.find((c) => c.id === id);

function Chip({ id, select }) {
  const c = commandById(id);
  if (!c) return null;
  return (
    <button type="button" className="dd-chip" onClick={() => select(id)}>
      <i className="dd-dot" style={{ background: groups[c.group] }} />
      {c.name}
      <ChevronRight />
    </button>
  );
}

function Details({ id, select }) {
  const c = commandById(id);
  if (!c) return null;
  const prev = edges.filter((e) => e[1] === id).map((e) => e[0]);
  const snippet = `export const command = ${JSON.stringify(c, null, 2)}`;
  return (
    <aside className="dd-details panel" aria-label="Command details">
      <button type="button" className="dd-close" title="Close details" onClick={() => select(null)}>
        <X />
      </button>
      <span className="dd-kind">
        <i className="dd-dot" style={{ background: groups[c.group] }} />
        {c.group}
      </span>
      <h2>{c.name}</h2>
      <p>{c.description}</p>
      <h4>
        <Terminal />
        Example
      </h4>
      <div className="dd-example">
        <pre>{c.example}</pre>
        <Clipboard text={c.example} />
      </div>
      {[
        [prev, 'Incoming'],
        [c.next, 'Next steps'],
      ].map(
        ([list, label]) =>
          list.length > 0 && (
            <section key={label}>
              <h4>
                <ArrowRight />
                {label}
              </h4>
              <div className="dd-chips">
                {list.map((n) => (
                  <Chip id={n} select={select} key={n} />
                ))}
              </div>
            </section>
          )
      )}
      <div className="dd-node-copy">
        <Clipboard text={snippet} label="Copy node JS" />
      </div>
    </aside>
  );
}

export default function DockerShowcase({ theme: controlledTheme, onToggleTheme }) {
  const [selected, select] = useState(null);
  const [category, filter] = useState(null);
  const [query, type] = useState('');
  const [search, showSearch] = useState(false);
  const [index, point] = useState(0);
  const [internalTheme, setInternalTheme] = useState('light');
  const inputRef = useRef(null);

  const theme = controlledTheme || internalTheme;
  const isLight = theme === 'light';
  const handleToggleTheme = () => {
    if (onToggleTheme) onToggleTheme();
    else setInternalTheme((t) => (t === 'dark' ? 'light' : 'dark'));
  };

  const results = commands.filter((c) => {
    const q = query.trim().toLowerCase();
    return (
      !q ||
      c.name.toLowerCase().includes(q) ||
      c.group.toLowerCase().includes(q) ||
      c.description.toLowerCase().includes(q)
    );
  });

  const choose = (id) => {
    select(id);
    showSearch(false);
    if (id) filter(null);
  };

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === '/' && document.activeElement?.tagName !== 'INPUT') {
        e.preventDefault();
        inputRef.current?.focus();
      }
      if (e.key === 'Escape') {
        showSearch(false);
        select(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <div className={`docker-dag-root${isLight ? '' : ' dark'}`}>
      <header className="dd-header">
        <div className="dd-brand">
          <svg viewBox="0 0 48 40" width="38" height="32" fill="currentColor" aria-hidden="true">
            <Docker size={42} />
          </svg>
          <h1>Docker Command Graph</h1>
        </div>
        <div className="dd-search">
          <Search />
          <input
            ref={inputRef}
            value={query}
            placeholder="Search Docker commands…"
            aria-label="Search Docker commands"
            onFocus={() => showSearch(true)}
            onBlur={() => setTimeout(() => showSearch(false), 120)}
            onChange={(e) => {
              type(e.target.value);
              point(0);
              showSearch(true);
            }}
            onKeyDown={(e) => {
              if (['ArrowDown', 'ArrowUp'].includes(e.key)) {
                e.preventDefault();
                point(
                  Math.max(
                    0,
                    Math.min(results.length - 1, index + (e.key === 'ArrowDown' ? 1 : -1))
                  )
                );
              }
              if (e.key === 'Enter' && results[index]) choose(results[index].id);
            }}
          />
          {query ? (
            <button
              type="button"
              title="Clear"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => {
                type('');
                point(0);
                inputRef.current?.focus();
              }}
            >
              <X />
            </button>
          ) : (
            <kbd>/</kbd>
          )}
          {search && (
            <div className="dd-results panel" onMouseDown={(e) => e.preventDefault()}>
              {results.map((c, i) => (
                <button
                  type="button"
                  className={i === index ? 'current' : ''}
                  key={c.id}
                  onClick={() => choose(c.id)}
                >
                  <i className="dd-dot" style={{ background: groups[c.group] }} />
                  {c.name}
                  <ChevronRight />
                </button>
              ))}
              {!results.length && <p>No matching commands</p>}
            </div>
          )}
        </div>
        <button
          type="button"
          className="dd-theme-btn"
          onClick={handleToggleTheme}
          aria-label={isLight ? 'Switch to dark mode' : 'Switch to light mode'}
        >
          {isLight ? '🌙 Dark' : '☀ Light'}
        </button>
      </header>
      <div className="dd-canvas">
        <DockerGraph
          onSelect={choose}
          selected={selected}
          highlight={search && query ? results[index]?.id : null}
          category={category}
          isLight={isLight}
          setCategory={(c) => {
            select(null);
            filter(c);
          }}
        />
        <div className="dd-stats">
          <Waypoints />
          {commands.length} commands <b />
          {edges.length} connections
        </div>
        {selected && <Details key={selected} id={selected} select={choose} />}
      </div>
    </div>
  );
}
