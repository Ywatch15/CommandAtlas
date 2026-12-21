'use client';

import React, { useState } from 'react';
import { X, Copy, Check, ArrowUpRight, ArrowRight, ArrowLeft, CodeXml } from 'lucide-react';
import { tools, edges } from '@/lib/kernelDag/tools.js';

export function CopyButton({ text, label }) {
  const [done, D] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const el = document.createElement('textarea');
      el.value = text;
      document.body.append(el);
      el.select();
      const ok = document.execCommand('copy');
      el.remove();
      if (!ok) return;
    }
    D(true);
    setTimeout(() => D(false), 1700);
  }

  return (
    <button type="button" title={done ? 'Copied' : 'Copy'} onClick={copy}>
      {done ? <Check /> : <Copy />}
      {label && (done ? 'Copied' : label)}
    </button>
  );
}

export function Badge({ tool }) {
  return (
    <span className="badge" style={{ color: tool.color, background: tool.color + '1a' }}>
      <tool.Icon />
    </span>
  );
}

export default function ToolCard({ name = 'kmod', onSelect, onClose, onCode }) {
  const [current, set] = useState(name);
  const i = tools.findIndex((t) => t.name === (onSelect ? name : current));
  const t = tools[i];
  if (!t) return null;
  const links = edges.filter(([a, b]) => a === i || b === i);

  return (
    <aside className="kgCard surface">
      <div className="panelTop">
        <span>Node details</span>
        {onClose && (
          <button type="button" onClick={onClose} title="Close details">
            <X />
          </button>
        )}
      </div>
      <div className="panelBody" key={t.name}>
        <div className="identity">
          <Badge tool={t} />
          <div>
            <h2>{t.name}</h2>
            <div style={{ color: t.color }}>{t.category}</div>
          </div>
        </div>
        <p>{t.description}</p>
        <h3>Example command</h3>
        <div className="terminal">
          <code>
            <b>$</b> {t.command}
          </code>
          <CopyButton text={t.command} />
        </div>
        <div className="caption">{t.caption}</div>
        <h3>
          Connections <small>{links.length}</small>
        </h3>
        {links.map(([a, b, label]) => {
          const j = a === i ? b : a;
          const v = tools[j];
          return (
            <button
              type="button"
              className="connection"
              key={j}
              title={label}
              onClick={() => (onSelect ? onSelect(j) : set(v.name))}
            >
              <Badge tool={v} />
              {v.name}
              {a === i ? <ArrowRight /> : <ArrowLeft />}
            </button>
          );
        })}
      </div>
      {onCode && (
        <div className="panelFoot">
          <button type="button" className="outline" onClick={onCode}>
            <CodeXml />
            Scenario JSON
            <ArrowUpRight />
          </button>
        </div>
      )}
    </aside>
  );
}
