// Zero-dependency PNG "architecture card" export (canvas snapshot, no domToPng needed).
import { NODE_W, NODE_H, KINDS, fmtMs, fmtQps } from './graph';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function exportCardPng({ title, nodes, edges, pos, sim, qps, theme, curved }) {
  const dark = theme !== 'light';
  const C = dark
    ? {
        bg: '#050505',
        surf: '#0c0c0c',
        surf2: '#141414',
        border: '#242424',
        text: '#f5f5f5',
        muted: '#9a9a9a',
        lime: '#a3e635',
        bad: '#f87171',
        warn: '#fbbf24',
      }
    : {
        bg: '#f6f7f4',
        surf: '#ffffff',
        surf2: '#eef1ea',
        border: '#d4d9ce',
        text: '#0b0d0a',
        muted: '#4d544a',
        lime: '#65a30d',
        bad: '#dc2626',
        warn: '#b45309',
      };
  if (!nodes.length) return false;
  const xs = nodes.map((n) => pos[n.id]?.x ?? 0);
  const ys = nodes.map((n) => pos[n.id]?.y ?? 0);
  const minX = Math.min(...xs);
  const minY = Math.min(...ys);
  const maxX = Math.max(...xs) + NODE_W;
  const maxY = Math.max(...ys) + NODE_H;
  const pad = 48;
  const head = 84;
  const foot = 56;
  const W = Math.max(720, maxX - minX + pad * 2);
  const H = maxY - minY + pad * 2 + head + foot;
  const S = 2;
  const cv = document.createElement('canvas');
  cv.width = W * S;
  cv.height = H * S;
  const ctx = cv.getContext('2d');
  ctx.scale(S, S);
  ctx.fillStyle = C.bg;
  ctx.fillRect(0, 0, W, H);
  // dots
  ctx.fillStyle = C.border;
  for (let x = 12; x < W; x += 24) for (let y = 12; y < H; y += 24) ctx.fillRect(x, y, 1.5, 1.5);
  const ox = pad + (W - (maxX - minX + pad * 2)) / 2 - minX;
  const oy = pad + head - minY;
  ctx.fillStyle = C.lime;
  ctx.font = '700 11px ui-monospace, Menlo, monospace';
  ctx.fillText('COMMANDATLAS · SYSTEM DESIGN', pad, 34);
  ctx.fillStyle = C.text;
  ctx.font = '700 22px ui-sans-serif, system-ui, sans-serif';
  ctx.fillText(title, pad, 62);

  const byId = Object.fromEntries(nodes.map((n) => [n.id, n]));
  edges.forEach((e) => {
    if (!byId[e.from] || !byId[e.to]) return;
    const a = pos[e.from];
    const b = pos[e.to];
    const x1 = a.x + NODE_W + ox;
    const y1 = a.y + NODE_H / 2 + oy;
    const x2 = b.x + ox;
    const y2 = b.y + NODE_H / 2 + oy;
    const hot = sim.pathEdges.has(e.id);
    ctx.strokeStyle = hot ? C.lime : C.border;
    ctx.lineWidth = hot ? 2.5 : 1.5;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    if (curved) {
      const dx = Math.max(40, Math.abs(x2 - x1) / 2);
      ctx.bezierCurveTo(x1 + dx, y1, x2 - dx, y2, x2, y2);
    } else {
      const mx = (x1 + x2) / 2;
      ctx.lineTo(mx, y1);
      ctx.lineTo(mx, y2);
      ctx.lineTo(x2, y2);
    }
    ctx.stroke();
  });
  nodes.forEach((n) => {
    const p = pos[n.id];
    const x = p.x + ox;
    const y = p.y + oy;
    const st = sim.status[n.id];
    const bad = st === 'failed' || st === 'saturated';
    const onPath = sim.path.includes(n.id);
    ctx.fillStyle = C.surf;
    rr(ctx, x, y, NODE_W, NODE_H, 10);
    ctx.fill();
    ctx.lineWidth = onPath || bad ? 2 : 1;
    ctx.strokeStyle = bad ? C.bad : onPath ? C.lime : C.border;
    ctx.stroke();
    ctx.fillStyle = C.lime;
    ctx.font = '16px ui-sans-serif, system-ui, sans-serif';
    ctx.fillText(KINDS[n.kind]?.icon || '■', x + 12, y + 28);
    ctx.fillStyle = C.text;
    ctx.font = '600 12px ui-sans-serif, system-ui, sans-serif';
    ctx.fillText(n.label.length > 19 ? n.label.slice(0, 18) + '…' : n.label, x + 36, y + 26);
    ctx.fillStyle = C.muted;
    ctx.font = '10px ui-monospace, Menlo, monospace';
    ctx.fillText(
      `${fmtMs(sim.lat[n.id])} · ${Math.round(sim.util[n.id] * 100)}% util`,
      x + 36,
      y + 44
    );
  });
  ctx.fillStyle = C.surf2;
  rr(ctx, pad, H - foot, W - pad * 2, 34, 8);
  ctx.fill();
  ctx.fillStyle = C.text;
  ctx.font = '600 12px ui-monospace, Menlo, monospace';
  ctx.fillText(
    `${fmtQps(qps)} QPS · slowest path ${fmtMs(sim.pathMs)} · ${sim.path.length} hops`,
    pad + 14,
    H - foot + 21
  );

  const url = cv.toDataURL('image/png');
  const a = document.createElement('a');
  a.href = url;
  a.download = `commandatlas-${title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .slice(0, 40)}.png`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  return true;
}
