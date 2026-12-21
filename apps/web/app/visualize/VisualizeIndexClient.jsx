'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import Card from '@/components/ui/Card.jsx';
import Badge from '@/components/ui/Badge.jsx';

export default function VisualizeIndexClient({ scenarios = [] }) {
  const [engineFilter, setEngineFilter] = useState('all');
  const [levelFilter, setLevelFilter] = useState('all');
  const [commandFilter, setCommandFilter] = useState('all');

  const engines = useMemo(
    () => ['all', ...Array.from(new Set(scenarios.map((s) => s.engine)))],
    [scenarios]
  );
  const levels = ['all', 'beginner', 'intermediate', 'advanced'];
  const commands = useMemo(
    () => ['all', ...Array.from(new Set(scenarios.flatMap((s) => s.commands || []))).sort()],
    [scenarios]
  );

  const filtered = useMemo(() => {
    return scenarios.filter((s) => {
      if (engineFilter !== 'all' && s.engine !== engineFilter) return false;
      if (levelFilter !== 'all' && s.level !== levelFilter) return false;
      if (commandFilter !== 'all' && !(s.commands || []).includes(commandFilter)) return false;
      return true;
    });
  }, [scenarios, engineFilter, levelFilter, commandFilter]);

  return (
    <div className="flex flex-col gap-6">
      <header>
        <span className="text-[11px] font-semibold uppercase tracking-wider text-accent-primary">
          Deterministic Offline Simulations
        </span>
        <h1 className="font-display text-[26px] sm:text-[30px] font-medium text-text-primary mt-1 mb-1">
          Interactive Visualizers
        </h1>
        <p className="text-[14px] text-text-secondary m-0">
          Step through Unix permissions and command mechanics in 3D or flat SVG with full keyboard
          and screen-reader transcripts.
        </p>
      </header>

      <div className="flex flex-wrap gap-3">
        <select
          aria-label="Filter by engine"
          value={engineFilter}
          onChange={(e) => setEngineFilter(e.target.value)}
          className="px-3 py-2 rounded-[var(--radius-sm)] bg-elevated border border-border-subtle text-[13px] text-text-primary"
        >
          {engines.map((eng) => (
            <option key={eng} value={eng}>
              Engine: {eng}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by level"
          value={levelFilter}
          onChange={(e) => setLevelFilter(e.target.value)}
          className="px-3 py-2 rounded-[var(--radius-sm)] bg-elevated border border-border-subtle text-[13px] text-text-primary"
        >
          {levels.map((lvl) => (
            <option key={lvl} value={lvl}>
              Level: {lvl}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by command"
          value={commandFilter}
          onChange={(e) => setCommandFilter(e.target.value)}
          className="px-3 py-2 rounded-[var(--radius-sm)] bg-elevated border border-border-subtle text-[13px] text-text-primary"
        >
          {commands.map((cmd) => (
            <option key={cmd} value={cmd}>
              Command: {cmd}
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((s) => (
          <Link key={s.id} href={`/visualize/${s.id}`} className="no-underline">
            <Card className="p-4 h-full flex flex-col justify-between gap-3 hover:border-accent-primary transition-colors">
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <Badge variant="accent">{s.engine}</Badge>
                  <Badge>{s.level}</Badge>
                </div>
                <h2 className="font-display text-[17px] font-medium text-text-primary m-0 mb-1">
                  {s.title}
                </h2>
                <p className="text-[13px] text-text-secondary m-0">{s.summary}</p>
              </div>
              <div className="flex flex-wrap gap-1.5 pt-2 border-t border-border-subtle">
                {(s.commands || []).map((c) => (
                  <span key={c} className="text-[11px] font-mono text-accent-primary">
                    ${c}
                  </span>
                ))}
              </div>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
