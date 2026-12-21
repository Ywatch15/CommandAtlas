// lib/layout.js
// Pure-JS DAG layout helpers (no React, no three.js needed).
// - computeLayout : longest-path layering + 3D positions ("layered" or "radial")
// - related       : ancestors + descendants of a node (used for hover highlight)

const TAU = Math.PI * 2;

export function computeLayout(nodes, rawEdges, mode = 'layered') {
  const ids = new Set(nodes.map((n) => n.id));
  const edges = rawEdges.filter(([a, b]) => ids.has(a) && ids.has(b));

  const parents = {};
  const children = {};
  nodes.forEach((n) => {
    parents[n.id] = [];
    children[n.id] = [];
  });
  edges.forEach(([a, b]) => {
    parents[b].push(a);
    children[a].push(b);
  });

  // ---- longest-path layering (cycle safe) ----
  const layer = {};
  const visit = (id, stack) => {
    if (layer[id] !== undefined) return layer[id];
    if (stack.has(id)) return 0;
    stack.add(id);
    layer[id] = parents[id].length ? Math.max(...parents[id].map((p) => visit(p, stack))) + 1 : 0;
    stack.delete(id);
    return layer[id];
  };
  nodes.forEach((n) => visit(n.id, new Set()));
  const K = Math.max(0, ...Object.values(layer));

  // ---- order nodes inside each layer by barycenter of parents (fewer crossings) ----
  let groups = Array.from({ length: K + 1 }, () => []);
  nodes.forEach((n) => groups[layer[n.id]].push(n.id));
  const rank = {};
  groups = groups.map((g, k) => {
    let ordered = g;
    if (k > 0) {
      ordered = g
        .map((id, i) => ({
          id,
          i,
          key: parents[id].length
            ? parents[id].reduce((s, p) => s + rank[p], 0) / parents[id].length
            : 0.5,
        }))
        .sort((a, b) => a.key - b.key || a.i - b.i)
        .map((o) => o.id);
    }
    ordered.forEach((id, i) => {
      rank[id] = ordered.length > 1 ? i / (ordered.length - 1) : 0.5;
    });
    return ordered;
  });

  // ---- positions ----
  const positions = {};
  if (mode === 'radial') {
    let prevR = 0;
    groups.forEach((g, k) => {
      const n = g.length;
      const r = k === 0 ? (n > 1 ? 2.4 : 0) : Math.max(k * 4.4, (n * 1.9) / TAU, prevR + 3);
      prevR = r;
      g.forEach((id, i) => {
        const ang = (i / n) * TAU + k * 0.35 - Math.PI / 2;
        const y = -(k - K / 2) * 1.0 + (k === 0 ? 0 : Math.sin(ang * 2 + k) * 0.7);
        positions[id] = [Math.cos(ang) * r, y, Math.sin(ang) * r];
      });
    });
  } else {
    const gap = 4.8;
    groups.forEach((g, k) => {
      const n = g.length;
      const x = (k - K / 2) * gap;
      g.forEach((id, i) => {
        if (n <= 4) {
          positions[id] = [x, (i - (n - 1) / 2) * 2.8, n > 1 ? (i % 2 ? 1.1 : -1.1) : 0];
        } else {
          const R = Math.max(3, n * 0.6);
          const a = (i / n) * TAU + k * 0.5;
          positions[id] = [x, Math.cos(a) * R, Math.sin(a) * R];
        }
      });
    });
  }

  // ---- extents (used by the camera auto-fit) ----
  let w = 4;
  let h = 4;
  let d = 0;
  Object.values(positions).forEach(([x, y, z]) => {
    w = Math.max(w, Math.abs(x) + 1.8);
    h = Math.max(h, Math.abs(y) + 1.8);
    d = Math.max(d, Math.abs(z));
  });

  return { positions, edges, layer, parents, children, groups, K, mode, extent: { w, h, d } };
}

export function related(layout, id) {
  const out = new Set([id]);
  const walk = (map) => {
    const stack = [id];
    while (stack.length) {
      const cur = stack.pop();
      (map[cur] || []).forEach((n) => {
        if (!out.has(n)) {
          out.add(n);
          stack.push(n);
        }
      });
    }
  };
  walk(layout.parents);
  walk(layout.children);
  return out;
}
