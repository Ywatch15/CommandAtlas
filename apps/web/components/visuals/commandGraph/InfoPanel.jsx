'use client';

// <InfoPanel /> — details for the selected node (or quick-start guide when none selected).
import { useState } from 'react';

const mono = 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';

const QUICK_START = [
  '// 1) Everything: scene + side panel',
  "import CommandDag from './dag/CommandDag.jsx'",
  '',
  'export default function Page() {',
  "  return <div style={{ height: '100vh' }}><CommandDag /></div>",
  '}',
  '',
  '// 2) Just the 3D canvas',
  "import DagScene from './dag/DagScene.jsx'",
  "import nodes from './dag/nodes.js'",
  '',
  '<div style={{ height: 500 }}>',
  '  <DagScene nodes={nodes} onSelect={(id) => console.log(id)} />',
  '</div>',
].join('\n');

function useCopy() {
  const [copied, setCopied] = useState(null);
  const copy = async (text, key) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    }
    setCopied(key);
    setTimeout(() => setCopied((c) => (c === key ? null : c)), 1400);
  };
  return [copied, copy];
}

function CopyBtn({ text, id, copied, copy, label = 'Copy', accent, isLight }) {
  const done = copied === id;
  return (
    <button
      type="button"
      onClick={() => copy(text, id)}
      style={{
        fontFamily: mono,
        fontSize: 11,
        padding: '4px 9px',
        borderRadius: 6,
        cursor: 'pointer',
        border: `1px solid ${done ? '#4ade80' : isLight ? 'rgba(15,23,42,.18)' : 'rgba(255,255,255,.18)'}`,
        background: done
          ? 'rgba(74,222,128,.14)'
          : isLight
            ? 'rgba(15,23,42,.06)'
            : 'rgba(255,255,255,.06)',
        color: done
          ? isLight
            ? '#15803d'
            : '#86efac'
          : accent || (isLight ? '#334155' : '#cbd5e1'),
        whiteSpace: 'nowrap',
      }}
    >
      {done ? '✓ Copied' : label}
    </button>
  );
}

const Label = ({ children, isLight }) => (
  <div
    style={{
      fontSize: 10.5,
      letterSpacing: 2,
      textTransform: 'uppercase',
      color: isLight ? '#64748b' : '#64748b',
      margin: '18px 0 8px',
      fontWeight: 600,
    }}
  >
    {children}
  </div>
);

const Chip = ({ node, color, onClick, isLight }) => (
  <button
    type="button"
    onClick={onClick}
    style={{
      fontFamily: mono,
      fontSize: 12,
      padding: '4px 10px',
      borderRadius: 999,
      cursor: 'pointer',
      color: isLight ? '#0f172a' : '#e2e8f0',
      background: isLight ? 'rgba(15,23,42,.05)' : 'rgba(255,255,255,.05)',
      border: `1px solid ${color}88`,
    }}
  >
    <span
      style={{
        display: 'inline-block',
        width: 7,
        height: 7,
        borderRadius: 99,
        background: color,
        marginRight: 6,
      }}
    />
    {node.label}
  </button>
);

const Code = ({ children, maxHeight, isLight }) => (
  <pre
    style={{
      margin: 0,
      padding: 12,
      borderRadius: 10,
      background: isLight ? '#0f172a' : '#02040a',
      border: isLight ? '1px solid rgba(15,23,42,.15)' : '1px solid rgba(255,255,255,.08)',
      color: '#c7d2fe',
      fontFamily: mono,
      fontSize: 12,
      lineHeight: 1.55,
      overflow: 'auto',
      maxHeight,
      whiteSpace: 'pre',
    }}
  >
    {children}
  </pre>
);

export default function InfoPanel({ node, graph, categories, onSelect, onClose, isLight = false }) {
  const [tab, setTab] = useState('overview');
  const [copied, copy] = useCopy();
  const colorOf = (n) => categories[n.category]?.color || '#94a3b8';
  const byId = (id) => graph.nodes.find((n) => n.id === id);

  const shell = {
    height: '100%',
    overflowY: 'auto',
    background: isLight
      ? 'linear-gradient(180deg, #ffffff 0%, #f8fafc 100%)'
      : 'linear-gradient(180deg, #0b1020 0%, #080b16 100%)',
    color: isLight ? '#0f172a' : '#e2e8f0',
    fontFamily: 'Inter, ui-sans-serif, system-ui, -apple-system, sans-serif',
    padding: 20,
    boxSizing: 'border-box',
    borderLeft: isLight ? '1px solid rgba(15,23,42,.1)' : '1px solid rgba(255,255,255,.08)',
  };

  if (!node) {
    return (
      <aside style={shell}>
        <div
          style={{
            fontSize: 11,
            letterSpacing: 3,
            color: isLight ? '#0284c7' : '#38bdf8',
            fontWeight: 700,
          }}
        >
          3D COMMAND GRAPH
        </div>
        <h2 style={{ fontSize: 24, margin: '8px 0 6px', fontWeight: 700 }}>
          Linux commands as a DAG
        </h2>
        <p
          style={{
            color: isLight ? '#475569' : '#94a3b8',
            fontSize: 14,
            lineHeight: 1.6,
            margin: 0,
          }}
        >
          Each sphere is a command. Arrows point from what you should learn{' '}
          <b style={{ color: isLight ? '#0f172a' : '#e2e8f0' }}>first</b> to what it{' '}
          <b style={{ color: isLight ? '#0f172a' : '#e2e8f0' }}>unlocks</b>. Click a node to see its
          full path highlighted.
        </p>

        <Label isLight={isLight}>Controls</Label>
        <ul
          style={{
            margin: 0,
            paddingLeft: 18,
            color: isLight ? '#475569' : '#94a3b8',
            fontSize: 13,
            lineHeight: 1.9,
          }}
        >
          <li>Drag — rotate</li>
          <li>Scroll / pinch — zoom</li>
          <li>Hover — trace the dependency path</li>
          <li>Click — open details + scenario</li>
        </ul>

        <Label isLight={isLight}>Use it on your site</Label>
        <Code maxHeight={300} isLight={isLight}>
          {QUICK_START}
        </Code>
        <div style={{ marginTop: 8, display: 'flex', justifyContent: 'flex-end' }}>
          <CopyBtn
            text={QUICK_START}
            id="qs"
            copied={copied}
            copy={copy}
            label="Copy snippet"
            isLight={isLight}
          />
        </div>
      </aside>
    );
  }

  const color = colorOf(node);
  const cat = categories[node.category];
  const parents = (node.dependsOn || []).map(byId).filter(Boolean);
  const children = graph.edges.filter((e) => e.from === node.id).map((e) => byId(e.to));
  const nodeJson = JSON.stringify(node, null, 2);
  const tabs = [
    ['overview', 'Overview'],
    ['examples', 'Examples'],
    ['code', 'Scenario'],
  ];

  return (
    <aside style={shell}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <span
          style={{
            fontSize: 11,
            padding: '3px 10px',
            borderRadius: 999,
            background: `${color}22`,
            color: isLight ? '#0f172a' : color,
            border: `1px solid ${color}66`,
            fontWeight: 600,
          }}
        >
          {cat?.label || node.category}
        </span>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          style={{
            background: 'none',
            border: 'none',
            color: isLight ? '#475569' : '#94a3b8',
            fontSize: 22,
            cursor: 'pointer',
            lineHeight: 1,
          }}
        >
          ×
        </button>
      </div>

      <h2
        style={{
          fontFamily: mono,
          fontSize: 32,
          margin: '12px 0 4px',
          color: isLight ? '#0f172a' : '#fff',
          textShadow: isLight ? 'none' : `0 0 24px ${color}88`,
        }}
      >
        {node.label}
      </h2>
      <p
        style={{
          margin: 0,
          color: isLight ? '#475569' : '#94a3b8',
          fontSize: 14.5,
          lineHeight: 1.55,
        }}
      >
        {node.summary}
      </p>

      <div
        style={{
          display: 'flex',
          gap: 4,
          marginTop: 18,
          padding: 3,
          borderRadius: 10,
          background: isLight ? 'rgba(15,23,42,.06)' : 'rgba(255,255,255,.05)',
        }}
      >
        {tabs.map(([k, l]) => (
          <button
            key={k}
            type="button"
            onClick={() => setTab(k)}
            style={{
              flex: 1,
              padding: '7px 0',
              fontSize: 13,
              fontWeight: 600,
              borderRadius: 8,
              border: 'none',
              cursor: 'pointer',
              color: tab === k ? '#0b1020' : isLight ? '#475569' : '#94a3b8',
              background: tab === k ? color : 'transparent',
            }}
          >
            {l}
          </button>
        ))}
      </div>

      {tab === 'overview' && (
        <>
          <Label isLight={isLight}>Syntax</Label>
          <div style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
            <div style={{ flex: 1 }}>
              <Code isLight={isLight}>{node.syntax}</Code>
            </div>
            <CopyBtn text={node.syntax} id="syn" copied={copied} copy={copy} isLight={isLight} />
          </div>

          <Label isLight={isLight}>What it does</Label>
          <p
            style={{
              margin: 0,
              color: isLight ? '#334155' : '#cbd5e1',
              fontSize: 14,
              lineHeight: 1.65,
            }}
          >
            {node.description}
          </p>

          {node.flags?.length > 0 && (
            <>
              <Label isLight={isLight}>Options</Label>
              <div style={{ display: 'grid', gap: 6 }}>
                {node.flags.map((f) => (
                  <div
                    key={f.flag}
                    style={{ display: 'flex', gap: 10, fontSize: 13, lineHeight: 1.5 }}
                  >
                    <code
                      style={{
                        fontFamily: mono,
                        color: isLight ? '#0369a1' : color,
                        minWidth: 96,
                        flexShrink: 0,
                      }}
                    >
                      {f.flag}
                    </code>
                    <span style={{ color: isLight ? '#475569' : '#94a3b8' }}>{f.desc}</span>
                  </div>
                ))}
              </div>
            </>
          )}

          {node.tip && (
            <div
              style={{
                marginTop: 18,
                padding: '10px 12px',
                borderRadius: 10,
                background: `${color}14`,
                border: `1px solid ${color}44`,
                fontSize: 13,
                lineHeight: 1.55,
                color: isLight ? '#0f172a' : '#e2e8f0',
              }}
            >
              💡 {node.tip}
            </div>
          )}

          <Label isLight={isLight}>Learn first ({parents.length})</Label>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {parents.length ? (
              parents.map((p) => (
                <Chip
                  key={p.id}
                  node={p}
                  color={colorOf(p)}
                  onClick={() => onSelect(p.id)}
                  isLight={isLight}
                />
              ))
            ) : (
              <span style={{ color: '#64748b', fontSize: 13 }}>Root command — start here.</span>
            )}
          </div>

          <Label isLight={isLight}>Unlocks ({children.length})</Label>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {children.length ? (
              children.map((c) => (
                <Chip
                  key={c.id}
                  node={c}
                  color={colorOf(c)}
                  onClick={() => onSelect(c.id)}
                  isLight={isLight}
                />
              ))
            ) : (
              <span style={{ color: '#64748b', fontSize: 13 }}>
                Leaf command — nothing depends on it.
              </span>
            )}
          </div>
        </>
      )}

      {tab === 'examples' && (
        <div style={{ marginTop: 6 }}>
          {node.examples?.map((ex, i) => (
            <div key={i} style={{ marginTop: 14 }}>
              <div
                style={{ fontSize: 12.5, color: isLight ? '#475569' : '#94a3b8', marginBottom: 6 }}
              >
                {ex.note}
              </div>
              <div style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <Code isLight={isLight}>
                    <span style={{ color: '#4ade80' }}>$ </span>
                    <span style={{ color: '#f8fafc' }}>{ex.cmd}</span>
                    {ex.output ? `\n${ex.output}` : ''}
                  </Code>
                </div>
                <CopyBtn
                  text={ex.cmd}
                  id={`ex${i}`}
                  copied={copied}
                  copy={copy}
                  isLight={isLight}
                />
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'code' && (
        <div style={{ marginTop: 6 }}>
          <Label isLight={isLight}>dag/commands/{node.id}.js</Label>
          <Code maxHeight={380} isLight={isLight}>
            {nodeJson}
          </Code>
          <div style={{ marginTop: 8, display: 'flex', justifyContent: 'flex-end' }}>
            <CopyBtn
              text={nodeJson}
              id="src"
              copied={copied}
              copy={copy}
              label="Copy JSON"
              accent={color}
              isLight={isLight}
            />
          </div>
        </div>
      )}
    </aside>
  );
}
