import { TOOLS } from './index.js';

/**
 * Builds a layered 3D layout of the DAG from the `links` declared in each tool file.
 *  - Validates that the graph is acyclic (throws otherwise)
 *  - Layers are "as late as possible" so wrappers sit right next to what they feed
 *  - X axis = flow direction, nodes within a layer are spread on a ring in the Y/Z plane
 */
export function buildGraph(tools = TOOLS, { layerGap = 5.2, ringRadius = 3.4 } = {}) {
  const byId = Object.fromEntries(tools.map((t) => [t.id, t]));
  const edges = [];
  tools.forEach((t) =>
    t.links.forEach((l) => {
      if (!byId[l.to]) throw new Error(`Unknown link target "${l.to}" from "${t.id}"`);
      edges.push({ id: `${t.id}->${l.to}`, from: t.id, to: l.to, label: l.label });
    })
  );

  // --- cycle check (Kahn) -------------------------------------------------
  const indeg = Object.fromEntries(tools.map((t) => [t.id, 0]));
  edges.forEach((e) => indeg[e.to]++);
  const queue = Object.keys(indeg).filter((id) => indeg[id] === 0);
  const topo = [];
  while (queue.length) {
    const id = queue.shift();
    topo.push(id);
    edges.filter((e) => e.from === id).forEach((e) => --indeg[e.to] === 0 && queue.push(e.to));
  }
  if (topo.length !== tools.length) throw new Error('Graph contains a cycle — not a DAG');

  // --- ALAP layering ------------------------------------------------------
  const depthToSink = {};
  [...topo].reverse().forEach((id) => {
    const outs = edges.filter((e) => e.from === id);
    depthToSink[id] = outs.length ? Math.max(...outs.map((e) => depthToSink[e.to] + 1)) : 0;
  });
  const maxDepth = Math.max(...Object.values(depthToSink));
  const layerOf = Object.fromEntries(tools.map((t) => [t.id, maxDepth - depthToSink[t.id]]));

  // --- positions ----------------------------------------------------------
  const layers = {};
  tools.forEach((t) => (layers[layerOf[t.id]] ||= []).push(t.id));
  const positions = {};
  Object.entries(layers).forEach(([layer, ids]) => {
    const n = ids.length;
    ids.forEach((id, i) => {
      const x = (Number(layer) - maxDepth / 2) * layerGap;
      if (n === 1) {
        positions[id] = [x, 0, 0];
      } else if (n === 2) {
        positions[id] = [x, i === 0 ? 2.1 : -2.1, i === 0 ? -1.6 : 1.6];
      } else {
        const a = (i / n) * Math.PI * 2 + Math.PI / 2 + Number(layer) * 0.5;
        positions[id] = [x, Math.sin(a) * ringRadius, Math.cos(a) * ringRadius];
      }
    });
  });

  const nodes = tools.map((t) => ({ ...t, layer: layerOf[t.id], position: positions[t.id] }));
  return { nodes, edges, topo, maxDepth };
}

export const GRAPH = buildGraph();
