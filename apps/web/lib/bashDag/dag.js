// dag.js — pure graph helpers (no React, no three.js). Safe to use anywhere.
import { COMMANDS, EDGES } from './commands.js';

/** Throws if the graph contains a cycle, otherwise returns a topological order (Kahn's algorithm). */
export function topologicalOrder(nodes = COMMANDS, edges = EDGES) {
  const indeg = new Map(nodes.map((n) => [n.id, 0]));
  edges.forEach((e) => indeg.set(e.to, indeg.get(e.to) + 1));
  const queue = [...indeg].filter(([, d]) => d === 0).map(([id]) => id);
  const order = [];
  while (queue.length) {
    const id = queue.shift();
    order.push(id);
    edges
      .filter((e) => e.from === id)
      .forEach((e) => {
        indeg.set(e.to, indeg.get(e.to) - 1);
        if (indeg.get(e.to) === 0) queue.push(e.to);
      });
  }
  if (order.length !== nodes.length) throw new Error('Graph has a cycle — it is not a DAG');
  return order;
}

/** Longest-path depth for every node (roots = 0). This is what the layers are built from. */
export function computeDepths(nodes = COMMANDS, edges = EDGES) {
  const depth = Object.fromEntries(nodes.map((n) => [n.id, 0]));
  topologicalOrder(nodes, edges).forEach((id) => {
    edges
      .filter((e) => e.from === id)
      .forEach((e) => {
        depth[e.to] = Math.max(depth[e.to], depth[id] + 1);
      });
  });
  return depth;
}

function walk(id, edges, dir) {
  const seen = new Set();
  const stack = [id];
  while (stack.length) {
    const cur = stack.pop();
    edges.forEach((e) => {
      const [a, b] = dir === 'down' ? [e.from, e.to] : [e.to, e.from];
      if (a === cur && !seen.has(b)) {
        seen.add(b);
        stack.push(b);
      }
    });
  }
  return seen;
}

export const descendantsOf = (id, edges = EDGES) => walk(id, edges, 'down');
export const ancestorsOf = (id, edges = EDGES) => walk(id, edges, 'up');

/** Group node ids by depth: [[layer0], [layer1], ...] */
export function layersOf(nodes = COMMANDS, edges = EDGES) {
  const depth = computeDepths(nodes, edges);
  const layers = [];
  nodes.forEach((n) => {
    (layers[depth[n.id]] ||= []).push(n.id);
  });
  return layers;
}

/**
 * Layouts return { [id]: [x, y, z] }.
 *  - "layered": layers march along the X axis, each layer fans out on a ring in the Y/Z plane.
 *  - "spiral":  a tree-like funnel — root on top, each layer a wider ring below it.
 */
export function computeLayout(mode = 'layered', nodes = COMMANDS, edges = EDGES) {
  const layers = layersOf(nodes, edges);
  const max = layers.length - 1;
  const out = {};
  layers.forEach((ids, depth) => {
    const n = ids.length;
    ids.forEach((id, i) => {
      if (mode === 'spiral') {
        const r = depth * 2.6;
        const a = (i / n) * Math.PI * 2 + depth * 0.9;
        out[id] = [Math.cos(a) * r, (max / 2 - depth) * 2.1, Math.sin(a) * r];
      } else {
        const r = n > 1 ? 1.2 + n * 0.5 : 0;
        const a = (i / n) * Math.PI * 2 + depth * 0.7;
        out[id] = [(depth - max / 2) * 3.9, Math.sin(a) * r, Math.cos(a) * r];
      }
    });
  });
  return out;
}

// Fail loudly during development if someone introduces a cycle.
topologicalOrder();
