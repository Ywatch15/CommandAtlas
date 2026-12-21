// ─────────────────────────────────────────────────────────────
//  graph.js  –  pure helpers: DAG layering, 3D layout, traversal
//  No React / three imports, so it can be reused anywhere.
// ─────────────────────────────────────────────────────────────

/** Longest-path layering (guarantees every edge points "forward"). */
export function computeLayers(nodes, edges) {
  const layer = Object.fromEntries(nodes.map((n) => [n.id, 0]));
  const incoming = Object.fromEntries(nodes.map((n) => [n.id, 0]));
  const out = Object.fromEntries(nodes.map((n) => [n.id, []]));
  edges.forEach((e) => {
    incoming[e.to]++;
    out[e.from].push(e.to);
  });

  // Kahn topological order
  const queue = nodes.filter((n) => incoming[n.id] === 0).map((n) => n.id);
  const order = [];
  while (queue.length) {
    const id = queue.shift();
    order.push(id);
    out[id].forEach((t) => {
      layer[t] = Math.max(layer[t], layer[id] + 1);
      if (--incoming[t] === 0) queue.push(t);
    });
  }
  if (order.length !== nodes.length) {
    throw new Error('Graph contains a cycle – it is not a DAG.');
  }
  return { layer, order };
}

/** Assign an [x, y, z] to each node: layers along X, a ring in the YZ plane. */
export function layout3D(nodes, edges, { xGap = 5.2, ringRadius = 3.6 } = {}) {
  const { layer } = computeLayers(nodes, edges);
  const maxLayer = Math.max(...Object.values(layer));
  const groups = {};
  nodes.forEach((n) => (groups[layer[n.id]] ||= []).push(n));

  const pos = {};
  Object.entries(groups).forEach(([l, list]) => {
    // keep related categories side by side
    list.sort((a, b) => a.category.localeCompare(b.category));
    const count = list.length;
    const x = (Number(l) - maxLayer / 2) * xGap;
    const r = count === 1 ? 0 : ringRadius * Math.min(1.35, 0.55 + count * 0.18);
    list.forEach((n, i) => {
      const a = (i / count) * Math.PI * 2 + Number(l) * 0.7;
      pos[n.id] = [x, Math.sin(a) * r, Math.cos(a) * r];
    });
  });
  return { positions: pos, layer, maxLayer };
}

/** All ancestors (prerequisites) or descendants of a node. */
export function walk(id, edges, direction = 'down') {
  const seen = new Set();
  const stack = [id];
  while (stack.length) {
    const cur = stack.pop();
    edges.forEach((e) => {
      const [a, b] = direction === 'down' ? [e.from, e.to] : [e.to, e.from];
      if (a === cur && !seen.has(b)) {
        seen.add(b);
        stack.push(b);
      }
    });
  }
  return seen;
}
