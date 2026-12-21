// ─────────────────────────────────────────────────────────────
//  snippet.js – builds a standalone, dependency-free JSX component
//  for a single command (inline styles only, just needs React).
// ─────────────────────────────────────────────────────────────
import { CATEGORIES } from './commands.js';

export const componentName = (id) =>
  id
    .split(/[-_]/)
    .map((p) => p.charAt(0).toUpperCase() + p.slice(1))
    .join('') + 'Card';

export function buildSnippet(cmd) {
  const cat = CATEGORIES[cmd.category];
  const data = JSON.stringify(
    {
      id: cmd.id,
      name: cmd.name,
      platform: cmd.platform,
      category: cat.label,
      color: cat.color,
      summary: cmd.summary,
      syntax: cmd.syntax,
      examples: cmd.examples,
      tip: cmd.tip,
    },
    null,
    2
  );
  const Name = componentName(cmd.id);

  return `import React from "react";

// ${cmd.name} – ${cat.label}
export const ${cmd.id.replace(/[^a-zA-Z0-9]/g, '_')}Data = ${data};

const d = ${cmd.id.replace(/[^a-zA-Z0-9]/g, '_')}Data;

export default function ${Name}() {
  return (
    <div
      style={{
        maxWidth: 520,
        padding: 20,
        borderRadius: 16,
        background: "#0b1020",
        color: "#e2e8f0",
        border: \`1px solid \${d.color}55\`,
        boxShadow: \`0 0 40px \${d.color}22\`,
        fontFamily: "ui-sans-serif, system-ui, sans-serif",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <span style={{ width: 10, height: 10, borderRadius: 99, background: d.color, boxShadow: \`0 0 12px \${d.color}\` }} />
        <h3 style={{ margin: 0, fontFamily: "ui-monospace, monospace", fontSize: 22 }}>{d.name}</h3>
        <span style={{ marginLeft: "auto", fontSize: 11, color: d.color }}>{d.category}</span>
      </div>
      <p style={{ fontSize: 12, color: "#94a3b8", margin: "4px 0 12px" }}>{d.platform}</p>
      <p style={{ fontSize: 14, lineHeight: 1.6, margin: "0 0 14px" }}>{d.summary}</p>

      <pre style={{ margin: 0, padding: 10, borderRadius: 8, background: "#020617", color: d.color, fontSize: 13, overflowX: "auto" }}>
        {d.syntax}
      </pre>

      <ul style={{ listStyle: "none", padding: 0, margin: "14px 0 0", display: "grid", gap: 8 }}>
        {d.examples.map((ex) => (
          <li key={ex.cmd}>
            <code style={{ display: "block", padding: "6px 10px", borderRadius: 6, background: "#111a33", fontSize: 12.5 }}>
              $ {ex.cmd}
            </code>
            <span style={{ fontSize: 11.5, color: "#94a3b8" }}>{ex.note}</span>
          </li>
        ))}
      </ul>

      <p style={{ marginTop: 14, fontSize: 12.5, color: "#cbd5e1", borderLeft: \`3px solid \${d.color}\`, paddingLeft: 10 }}>
        💡 {d.tip}
      </p>
    </div>
  );
}
`;
}
