// ─────────────────────────────────────────────────────────────
//  buildGraph(nodes) → { nodes, edges, up, down, layers }
//  Turns plain node objects (with `dependsOn`) into a 3D DAG layout.
//   • depth  = longest path from any root  (the "layer")
//   • layers are spread along the X axis
//   • nodes in a layer are placed on a ring in the Y/Z plane
//   • up[id]   = Set of all ancestors   (what you should know first)
//   • down[id] = Set of all descendants (what this unlocks)
// ─────────────────────────────────────────────────────────────

export function buildGraph(rawNodes, { layerGap = 5, ringMin = 2.2, ringPerNode = 0.72 } = {}) {
  const byId = new Map(rawNodes.map((n) => [n.id, n]));

  // keep only valid dependencies
  const parents = new Map();
  rawNodes.forEach((n) => {
    parents.set(
      n.id,
      (n.dependsOn || []).filter((p) => byId.has(p) && p !== n.id)
    );
  });

  // depth (longest path) with cycle protection → it is a DAG, but be safe
  const depthMemo = new Map();
  const visiting = new Set();
  const depthOf = (id) => {
    if (depthMemo.has(id)) return depthMemo.get(id);
    if (visiting.has(id)) return 0;
    visiting.add(id);
    const ps = parents.get(id);
    const d = ps.length ? Math.max(...ps.map(depthOf)) + 1 : 0;
    visiting.delete(id);
    depthMemo.set(id, d);
    return d;
  };
  rawNodes.forEach((n) => depthOf(n.id));

  // group by layer
  const maxDepth = Math.max(0, ...depthMemo.values());
  const layers = Array.from({ length: maxDepth + 1 }, () => []);
  rawNodes.forEach((n) => layers[depthMemo.get(n.id)].push(n));

  // edges parent → child
  const edges = [];
  rawNodes.forEach((n) =>
    parents.get(n.id).forEach((p) => edges.push({ id: `${p}->${n.id}`, from: p, to: n.id }))
  );

  // children map + degree
  const children = new Map(rawNodes.map((n) => [n.id, []]));
  edges.forEach((e) => children.get(e.from).push(e.to));

  // positions
  const layerInfo = [];
  const laidOut = [];
  layers.forEach((layer, depth) => {
    layer.sort((a, b) => a.category.localeCompare(b.category) || a.id.localeCompare(b.id));
    const count = layer.length;
    const radius = count === 1 ? 0 : Math.max(ringMin, count * ringPerNode);
    const x = (depth - maxDepth / 2) * layerGap;
    layerInfo.push({ depth, x, radius, count });
    layer.forEach((n, i) => {
      const angle = (i / count) * Math.PI * 2 + depth * 0.7;
      laidOut.push({
        ...n,
        depth,
        degree: parents.get(n.id).length + children.get(n.id).length,
        position: [x, Math.sin(angle) * radius, Math.cos(angle) * radius],
      });
    });
  });

  // transitive closure
  const collect = (start, map) => {
    const seen = new Set();
    const stack = [...map.get(start)];
    while (stack.length) {
      const id = stack.pop();
      if (seen.has(id)) continue;
      seen.add(id);
      map.get(id).forEach((x) => stack.push(x));
    }
    return seen;
  };
  const up = {};
  const down = {};
  rawNodes.forEach((n) => {
    up[n.id] = collect(n.id, parents);
    down[n.id] = collect(n.id, children);
  });

  return { nodes: laidOut, edges, up, down, layers: layerInfo };
}
