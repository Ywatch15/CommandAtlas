// Export helpers: Mermaid text, JSON blueprint and PNG summary card.
// Everything that touches window/document lives inside functions that are only called from
// event handlers, so nothing here runs during SSR.

import { NODE_W, NODE_H, graphBounds, fmtQps } from './engine';

const safeId = (id) => id.replace(/[^a-zA-Z0-9_]/g, '_');
const esc = (s) => String(s).replace(/"/g, "'");

export function toMermaid(design, graph) {
  const lines = [
    `%% CommandAtlas System Design Lab - #${String(design.number).padStart(2, '0')} ${esc(design.title)}`,
    'flowchart LR',
  ];
  for (const n of graph.nodes) {
    lines.push(
      `  ${safeId(n.id)}["${esc(n.label)}<br/>${n.latencyMs}ms · ${fmtQps(n.capacityQps)} qps"]`
    );
  }
  for (const e of graph.edges) {
    const arrow = e.backpressure === 'queue' ? '-.->' : e.isCritical ? '==>' : '-->';
    lines.push(`  ${safeId(e.from)} ${arrow}|${esc(e.protocol)}| ${safeId(e.to)}`);
  }
  const crit = graph.nodes.filter((n) =>
    graph.edges.some((e) => e.isCritical && (e.from === n.id || e.to === n.id))
  );
  if (crit.length) {
    lines.push('  classDef crit stroke:#65a30d,stroke-width:2px;');
    lines.push(`  class ${crit.map((n) => safeId(n.id)).join(',')} crit;`);
  }
  return lines.join('\n');
}

export function toJSONExport(design, graph, state) {
  const meta = { ...design };
  delete meta.nodes;
  delete meta.edges;
  return JSON.stringify(
    {
      schema: 'commandatlas.system-design/v1',
      exportedAt: new Date().toISOString(),
      design: { ...meta, nodes: graph.nodes, edges: graph.edges },
      state,
    },
    null,
    2
  );
}

export function downloadBlob(blob, filename) {
  if (typeof document === 'undefined') return;
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export async function copyText(text) {
  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* fall through */
  }
  return false;
}

function wrapText(ctx, text, maxWidth) {
  const words = String(text).split(' ');
  const lines = [];
  let line = '';
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = w;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function renderCardPNG(design, graph, evalResult, theme, qps) {
  return new Promise((resolve) => {
    const dark = theme !== 'light';
    const c = {
      bg: dark ? '#050505' : '#f6f7f4',
      panel: dark ? '#0c0c0c' : '#ffffff',
      line: dark ? '#2a2f1f' : '#d4d9c8',
      accent: dark ? '#a3e635' : '#65a30d',
      text: dark ? '#f3f4f0' : '#10130a',
      muted: dark ? '#9aa08c' : '#5b6350',
    };
    const W = 1200;
    const H = 630;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = c.bg;
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = c.panel;
    roundRect(ctx, 24, 24, W - 48, H - 48, 20);
    ctx.fill();
    ctx.strokeStyle = c.line;
    ctx.lineWidth = 2;
    ctx.stroke();

    // header
    ctx.fillStyle = c.accent;
    roundRect(ctx, 56, 56, 44, 44, 10);
    ctx.fill();
    ctx.fillStyle = dark ? '#050505' : '#ffffff';
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('CA', 78, 85);
    ctx.textAlign = 'left';
    ctx.fillStyle = c.accent;
    ctx.font = 'bold 13px ui-monospace, monospace';
    ctx.fillText('COMMANDATLAS · SYSTEM DESIGN LAB', 116, 70);
    ctx.fillStyle = c.text;
    ctx.font = 'bold 30px system-ui, sans-serif';
    ctx.fillText(`#${String(design.number).padStart(2, '0')} ${design.title}`, 116, 100);
    ctx.fillStyle = c.muted;
    ctx.font = '16px system-ui, sans-serif';
    wrapText(ctx, design.subtitle, W - 160)
      .slice(0, 2)
      .forEach((l, i) => ctx.fillText(l, 56, 136 + i * 22));

    // stats
    const slow = evalResult.slowest ? `${Math.round(evalResult.slowest.latency)}ms` : 'n/a';
    const stats = [
      `SLO p99 ${design.sloP99Ms}ms`,
      `Slowest ${slow}`,
      design.availability,
      `${fmtQps(qps)} QPS`,
      design.difficulty,
    ];
    let sx = 56;
    ctx.font = 'bold 13px ui-monospace, monospace';
    for (const s of stats) {
      const w = ctx.measureText(s).width + 26;
      ctx.fillStyle = dark ? '#151a0d' : '#eef3e2';
      roundRect(ctx, sx, 184, w, 28, 14);
      ctx.fill();
      ctx.strokeStyle = c.line;
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = c.accent;
      ctx.fillText(s, sx + 13, 203);
      sx += w + 10;
    }

    // graph
    const b = graphBounds(graph.nodes);
    const area = { x: 56, y: 232, w: W - 112, h: H - 232 - 64 };
    const gw = b.maxX - b.minX;
    const gh = b.maxY - b.minY;
    const k = Math.min(area.w / gw, area.h / gh, 1);
    const ox = area.x + (area.w - gw * k) / 2 - b.minX * k;
    const oy = area.y + (area.h - gh * k) / 2 - b.minY * k;
    const byId = new Map(graph.nodes.map((n) => [n.id, n]));
    for (const e of graph.edges) {
      const f = byId.get(e.from);
      const t = byId.get(e.to);
      if (!f || !t) continue;
      const x1 = ox + (f.x + NODE_W) * k;
      const y1 = oy + (f.y + NODE_H / 2) * k;
      const x2 = ox + t.x * k;
      const y2 = oy + (t.y + NODE_H / 2) * k;
      ctx.strokeStyle = e.isCritical ? c.accent : c.line;
      ctx.lineWidth = e.isCritical ? 2 : 1;
      ctx.setLineDash(e.backpressure === 'queue' ? [5, 4] : []);
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      const dx = Math.max(24, Math.abs(x2 - x1) / 2);
      ctx.bezierCurveTo(x1 + dx, y1, x2 - dx, y2, x2, y2);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    for (const n of graph.nodes) {
      const x = ox + n.x * k;
      const y = oy + n.y * k;
      const w = NODE_W * k;
      const h = NODE_H * k;
      ctx.fillStyle = dark ? '#10140a' : '#f4f8ea';
      roundRect(ctx, x, y, w, h, 6 * k + 2);
      ctx.fill();
      ctx.strokeStyle = c.accent;
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.fillStyle = c.text;
      ctx.font = `bold ${Math.max(8, Math.round(11 * k + 2))}px system-ui, sans-serif`;
      const label = n.label.length > 26 ? `${n.label.slice(0, 25)}…` : n.label;
      ctx.fillText(label, x + 6, y + h / 2 + 3);
    }

    // footer
    ctx.fillStyle = c.muted;
    ctx.font = '13px ui-monospace, monospace';
    ctx.fillText(
      `${design.category} · visualizer: ${design.visualizerKey} · ${new Date().toISOString().slice(0, 10)}`,
      56,
      H - 40
    );

    canvas.toBlob((blob) => resolve(blob), 'image/png');
  });
}
