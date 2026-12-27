// Pure simulation helpers for the System Design Lab (no React, no window access).

export const NODE_W = 164;
export const NODE_H = 58;

export const QPS_MIN = 100;
export const QPS_MAX = 10000000;
export const QPS_PRESETS = [
  { id: 'normal', label: 'Normal · 8k', qps: 8000 },
  { id: 'peak', label: 'Peak hour · 22k', qps: 22000 },
  { id: 'spike', label: 'Spike · 120k', qps: 120000 },
  { id: 'viral', label: 'Viral · 1M', qps: 1000000 },
  { id: 'stress', label: 'Stress · 5M', qps: 5000000 },
];

export function fmtQps(n) {
  if (n >= 1e6) return `${+(n / 1e6).toFixed(1)}M`;
  if (n >= 1e3) return `${+(n / 1e3).toFixed(n < 1e5 ? 1 : 0)}k`;
  return String(Math.round(n));
}

export function qpsFromSlider(v) {
  const raw = Math.pow(10, 2 + (Math.max(0, Math.min(100, v)) / 100) * 5);
  const mag = Math.pow(10, Math.floor(Math.log10(raw)) - 1);
  return Math.max(QPS_MIN, Math.min(QPS_MAX, Math.round(raw / mag) * mag));
}

export function sliderFromQps(q) {
  const c = Math.max(QPS_MIN, Math.min(QPS_MAX, q));
  return ((Math.log10(c) - 2) / 5) * 100;
}

function inflate(util) {
  if (util <= 0.6) return 1;
  if (util < 1) return 1 + 3 * Math.pow((util - 0.6) / 0.4, 2);
  return Math.min(20, 4 + (util - 1) * 6);
}

// Build the working graph from a blueprint + persisted edits.
export function buildGraph(design, edits) {
  const e = edits || {};
  const removedNodes = new Set(e.removedNodes || []);
  const removedEdges = new Set(e.removedEdges || []);
  const pos = e.pos || {};
  const nodes = design.nodes
    .filter((n) => !removedNodes.has(n.id))
    .map((n) => (pos[n.id] ? { ...n, x: pos[n.id].x, y: pos[n.id].y } : n));
  const ids = new Set(nodes.map((n) => n.id));
  const edges = [...design.edges, ...(e.addedEdges || [])].filter(
    (ed) => !removedEdges.has(ed.id) && ids.has(ed.from) && ids.has(ed.to)
  );
  return { nodes, edges };
}

function criticalEdges(edges) {
  return edges.filter((e) => e.isCritical && e.backpressure !== 'queue');
}

function enumeratePaths(nodes, edges) {
  const crit = criticalEdges(edges);
  const out = new Map();
  const incoming = new Set();
  for (const e of crit) {
    if (!out.has(e.from)) out.set(e.from, []);
    out.get(e.from).push(e);
    incoming.add(e.to);
  }
  const sources = nodes.filter((n) => out.has(n.id) && !incoming.has(n.id));
  const paths = [];
  const walk = (id, nodeIds, edgeIds) => {
    const next = out.get(id);
    if (!next || next.length === 0) {
      if (edgeIds.length > 0) paths.push({ nodeIds: nodeIds.slice(), edgeIds: edgeIds.slice() });
      return;
    }
    for (const e of next) {
      if (nodeIds.includes(e.to)) continue;
      nodeIds.push(e.to);
      edgeIds.push(e.id);
      walk(e.to, nodeIds, edgeIds);
      nodeIds.pop();
      edgeIds.pop();
    }
  };
  for (const s of sources) walk(s.id, [s.id], []);
  return paths;
}

function saturatedHint(nodeInfo) {
  return Object.values(nodeInfo).some((i) => i.state === 'saturated');
}

// Evaluate load, latency, failure blast radius and the slowest viable path.
export function evaluate(design, graph, qps, failedIds) {
  const { nodes, edges } = graph;
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const failed = new Set([...failedIds].filter((id) => byId.has(id)));

  // 1. load weights (fraction of ingress QPS each node sees)
  const weight = new Map();
  const incoming = new Set(edges.map((e) => e.to));
  for (const n of nodes) {
    if (!incoming.has(n.id)) weight.set(n.id, typeof n.share === 'number' ? n.share : 1);
  }
  for (let pass = 0; pass < nodes.length + 1; pass++) {
    let changed = false;
    for (const e of edges) {
      const from = byId.get(e.from);
      const to = byId.get(e.to);
      if (!from || !to || !weight.has(e.from)) continue;
      let share = typeof to.share === 'number' ? to.share : 1;
      // a dead cache stops absorbing reads: everything stampedes downstream
      if (failed.has(e.from) && from.kind === 'cache') share = 1;
      const w = weight.get(e.from) * share;
      if (!weight.has(e.to) || w > weight.get(e.to) + 1e-9) {
        weight.set(e.to, w);
        changed = true;
      }
    }
    if (!changed) break;
  }

  // 2. blast radius (downstream of failures + direct callers)
  const blast = new Set();
  const queue = [...failed];
  const seen = new Set(failed);
  while (queue.length) {
    const id = queue.shift();
    for (const e of edges) {
      if (e.from === id && !seen.has(e.to)) {
        seen.add(e.to);
        blast.add(e.to);
        queue.push(e.to);
      }
    }
  }
  for (const e of edges) {
    if (failed.has(e.to) && !failed.has(e.from)) blast.add(e.from);
  }

  // 3. per-node state
  const nodeInfo = {};
  const saturated = [];
  for (const n of nodes) {
    const w = weight.has(n.id) ? weight.get(n.id) : 0;
    const load = qps * w;
    const util = n.capacityQps > 0 ? load / n.capacityQps : 0;
    let state = 'ok';
    if (failed.has(n.id)) state = 'failed';
    else if (util >= 1) state = 'saturated';
    else if (blast.has(n.id)) state = 'impacted';
    else if (util >= 0.8) state = 'hot';
    if (state === 'saturated') saturated.push({ id: n.id, label: n.label, util });
    nodeInfo[n.id] = {
      weight: w,
      load,
      util,
      state,
      effLatency: failed.has(n.id) ? Infinity : n.latencyMs * inflate(util),
    };
  }

  // 4. edges
  const edgeInfo = {};
  for (const e of edges) {
    let state = 'ok';
    if (failed.has(e.from) || failed.has(e.to)) state = 'failed';
    else if (blast.has(e.from) || blast.has(e.to)) state = 'impacted';
    else if (
      (nodeInfo[e.to] && nodeInfo[e.to].util >= 1) ||
      (nodeInfo[e.from] && nodeInfo[e.from].util >= 1)
    )
      state = 'hot';
    edgeInfo[e.id] = { state };
  }

  // 5. paths
  const allPaths = enumeratePaths(nodes, edges);
  const edgeById = new Map(edges.map((e) => [e.id, e]));
  const scored = allPaths.map((p) => {
    const viable = p.nodeIds.every((id) => !failed.has(id));
    let latency = 0;
    for (const id of p.nodeIds) latency += viable ? nodeInfo[id].effLatency : 0;
    for (const id of p.edgeIds) latency += edgeById.get(id).latencyMs;
    return { ...p, viable, latency };
  });
  const viablePaths = scored.filter((p) => p.viable);
  const slowest = viablePaths.length
    ? viablePaths.reduce((a, b) => (b.latency > a.latency ? b : a))
    : null;

  const slo = design.sloP99Ms;
  let status = 'ok';
  let message = '';
  if (scored.length === 0) {
    status = 'none';
    message = 'No critical request path - reconnect nodes or press Reset.';
  } else if (!slowest) {
    status = 'outage';
    message = 'Outage: every critical path crosses a failed node.';
  } else if (slowest.latency > slo) {
    status = 'breach';
    message = `SLO breach: ${Math.round(slowest.latency - slo)}ms over budget`;
  } else {
    message = `Within SLO with ${Math.round(slo - slowest.latency)}ms headroom`;
  }
  const lost = scored.length - viablePaths.length;
  let tone = status === 'ok' ? 'ok' : status === 'breach' ? 'warn' : 'bad';
  if (status === 'ok' && failed.size > 0) {
    if (lost > 0) {
      tone = 'warn';
      message = `Degraded: ${lost} of ${scored.length} critical paths lost · ${Math.round(slo - slowest.latency)}ms headroom`;
    } else {
      message = `Request path unaffected · ${blast.size} node(s) impacted off-path (async lag / stale data)`;
    }
  } else if (status === 'ok' && saturatedHint(nodeInfo)) {
    tone = 'warn';
    message += ` · ${saturated.length} node(s) saturated`;
  }

  return {
    nodeInfo,
    edgeInfo,
    failed,
    blast,
    saturated,
    paths: scored,
    slowest,
    status,
    tone,
    message,
    slo,
    degraded: scored.length > 0 && viablePaths.length < scored.length && viablePaths.length > 0,
  };
}

// Layered auto-layout (left to right).
export function autoLayout(nodes, edges) {
  const ids = nodes.map((n) => n.id);
  const layer = new Map(ids.map((id) => [id, 0]));
  for (let pass = 0; pass < ids.length; pass++) {
    let changed = false;
    for (const e of edges) {
      if (!layer.has(e.from) || !layer.has(e.to)) continue;
      const want = layer.get(e.from) + 1;
      if (want > layer.get(e.to) && want <= ids.length) {
        layer.set(e.to, want);
        changed = true;
      }
    }
    if (!changed) break;
  }
  const columns = new Map();
  for (const n of nodes) {
    const l = layer.get(n.id);
    if (!columns.has(l)) columns.set(l, []);
    columns.get(l).push(n);
  }
  const pos = {};
  for (const [l, list] of columns) {
    list.sort((a, b) => a.y - b.y);
    list.forEach((n, i) => {
      pos[n.id] = { x: l * 236, y: 220 + (i - (list.length - 1) / 2) * 98 };
    });
  }
  return pos;
}

export function graphBounds(nodes) {
  if (!nodes.length) return { minX: 0, minY: 0, maxX: 400, maxY: 300 };
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const n of nodes) {
    minX = Math.min(minX, n.x);
    minY = Math.min(minY, n.y);
    maxX = Math.max(maxX, n.x + NODE_W);
    maxY = Math.max(maxY, n.y + NODE_H);
  }
  return { minX, minY, maxX, maxY };
}
