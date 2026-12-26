// Pure graph helpers for the /system-design flowchart engine (no React, no deps).

export const NODE_W = 176;
export const NODE_H = 64;
export const TIMEOUT_MS = 3000;

export const KINDS = {
  client: { icon: '◎', label: 'Client', lat: 20, cap: 1e9 },
  edge: { icon: '⛨', label: 'Edge / Gateway', lat: 8, cap: 200000 },
  lb: { icon: '⇉', label: 'Load Balancer', lat: 2, cap: 300000 },
  service: { icon: '⬡', label: 'Service', lat: 25, cap: 20000 },
  cache: { icon: '⚡', label: 'Cache', lat: 2, cap: 150000 },
  db: { icon: '▤', label: 'Database', lat: 12, cap: 8000 },
  queue: { icon: '≋', label: 'Queue / Log', lat: 6, cap: 100000 },
  worker: { icon: '⚙', label: 'Worker', lat: 40, cap: 15000 },
  storage: { icon: '▦', label: 'Object Store', lat: 30, cap: 40000 },
  cdn: { icon: '◍', label: 'CDN', lat: 6, cap: 400000 },
  obs: { icon: '◉', label: 'Observability', lat: 5, cap: 120000 },
  ctrl: { icon: '✦', label: 'Control Plane', lat: 15, cap: 6000 },
};

/** "a>b" | "a>b:0.1" | "a>b:0.1|miss"  ->  edge objects */
export function parseEdges(list) {
  return list.map((s, i) => {
    const [pair, label] = s.split('|');
    const [ends, w] = pair.split(':');
    const [from, to] = ends.split('>');
    const lab = label || '';
    return {
      id: `e${i}_${from}_${to}`,
      from,
      to,
      w: w === undefined ? 1 : Number(w),
      label: lab,
      async: lab.startsWith('~'),
    };
  });
}

export function autoLayout(nodes, edges) {
  const ids = nodes.map((n) => n.id);
  const set = new Set(ids);
  const preds = {};
  const succs = {};
  ids.forEach((id) => {
    preds[id] = [];
    succs[id] = [];
  });
  edges.forEach((e) => {
    if (e.from !== e.to && set.has(e.from) && set.has(e.to)) {
      succs[e.from].push(e.to);
      preds[e.to].push(e.from);
    }
  });
  const indeg = {};
  ids.forEach((id) => (indeg[id] = preds[id].length));
  const rank = {};
  const queue = ids.filter((id) => indeg[id] === 0);
  queue.forEach((id) => (rank[id] = 0));
  let guard = 0;
  while (queue.length && guard++ < 10000) {
    const u = queue.shift();
    succs[u].forEach((v) => {
      rank[v] = Math.max(rank[v] ?? 0, rank[u] + 1);
      indeg[v] -= 1;
      if (indeg[v] === 0) queue.push(v);
    });
  }
  // cycle leftovers
  ids.forEach((id) => {
    if (rank[id] === undefined) {
      const pr = preds[id].map((p) => rank[p]).filter((r) => r !== undefined);
      rank[id] = pr.length ? Math.max(...pr) + 1 : 0;
    }
  });
  const maxRank = Math.max(0, ...ids.map((id) => rank[id]));
  const layers = Array.from({ length: maxRank + 1 }, () => []);
  ids.forEach((id) => layers[rank[id]].push(id));
  // barycenter sweeps
  const index = {};
  const reindex = () => layers.forEach((l) => l.forEach((id, i) => (index[id] = i)));
  reindex();
  for (let pass = 0; pass < 4; pass++) {
    const down = pass % 2 === 0;
    const order = down ? layers.map((_, i) => i) : layers.map((_, i) => layers.length - 1 - i);
    order.forEach((li) => {
      const nb = down ? preds : succs;
      const score = (id) => {
        const ns = nb[id].filter((n) => index[n] !== undefined);
        return ns.length ? ns.reduce((a, n) => a + index[n], 0) / ns.length : index[id];
      };
      layers[li].sort((a, b) => score(a) - score(b));
      layers[li].forEach((id, i) => (index[id] = i));
    });
  }
  const GAPX = 84;
  const GAPY = 30;
  const maxCount = Math.max(1, ...layers.map((l) => l.length));
  const pos = {};
  layers.forEach((l, r) => {
    const off = ((maxCount - l.length) * (NODE_H + GAPY)) / 2;
    l.forEach((id, i) => {
      pos[id] = { x: r * (NODE_W + GAPX), y: off + i * (NODE_H + GAPY) };
    });
  });
  return pos;
}

export function compileBlueprint(bp) {
  const nodes = bp.nodes.map((n) => ({ ...n, rep: 1 }));
  const edges = parseEdges(bp.edges);
  return { nodes, edges, pos: autoLayout(nodes, edges) };
}

function topo(nodes, edges) {
  const ids = nodes.map((n) => n.id);
  const set = new Set(ids);
  const indeg = {};
  const out = {};
  ids.forEach((id) => {
    indeg[id] = 0;
    out[id] = [];
  });
  edges.forEach((e) => {
    if (set.has(e.from) && set.has(e.to) && e.from !== e.to) {
      out[e.from].push(e.to);
      indeg[e.to] += 1;
    }
  });
  const q = ids.filter((id) => indeg[id] === 0);
  const order = [];
  while (q.length) {
    const u = q.shift();
    order.push(u);
    out[u].forEach((v) => {
      indeg[v] -= 1;
      if (indeg[v] === 0) q.push(v);
    });
  }
  ids.forEach((id) => {
    if (!order.includes(id)) order.push(id); // cycle members go last
  });
  return order;
}

function reach(startIds, adj) {
  const seen = new Set();
  const stack = [...startIds];
  while (stack.length) {
    const u = stack.pop();
    (adj[u] || []).forEach((v) => {
      if (!seen.has(v)) {
        seen.add(v);
        stack.push(v);
      }
    });
  }
  return seen;
}

/**
 * simulate(nodes, edges, qps, failedIds)
 * - propagates QPS through weighted edges (w = fraction of the node's output)
 * - utilisation = load / (cap * replicas); latency inflates with queueing, saturates >100%
 * - failed node: hard fail (timeout) unless node.softFail (fast-fail; cache bypass => weights forced to 1)
 * - blast radius: descendants (starved/impacted) + ancestors (retry pressure)
 */
export function simulate(nodes, edges, qps, failedIds = []) {
  const failed = new Set(failedIds.filter((id) => nodes.some((n) => n.id === id)));
  const byId = {};
  nodes.forEach((n) => (byId[n.id] = n));
  const valid = edges.filter((e) => byId[e.from] && byId[e.to] && e.from !== e.to);
  const incoming = {};
  const outgoing = {};
  const fwd = {};
  const back = {};
  nodes.forEach((n) => {
    incoming[n.id] = [];
    outgoing[n.id] = [];
    fwd[n.id] = [];
    back[n.id] = [];
  });
  const pback = {};
  nodes.forEach((n) => (pback[n.id] = []));
  valid.forEach((e) => {
    incoming[e.to].push(e);
    outgoing[e.from].push(e);
    fwd[e.from].push(e.to);
    back[e.to].push(e.from);
    if (!e.async) pback[e.to].push(e.from);
  });
  const order = topo(nodes, valid);
  const load = {};
  const state = {};
  const edgeFlow = {};
  order.forEach((id) => {
    const n = byId[id];
    let l = incoming[id].reduce((a, e) => a + (edgeFlow[e.id] || 0), 0);
    if (incoming[id].length === 0) l = qps * (n.in ?? 1);
    load[id] = l;
    const capacity = Math.max(1, n.cap * (n.rep || 1));
    const util = l / capacity;
    const isFailed = failed.has(id);
    const served = Math.min(l, capacity) * (n.gain ?? 1);
    outgoing[id].forEach((e) => {
      let flow;
      if (isFailed && n.softFail)
        flow = Math.min(l, capacity * 4) * (n.gain ?? 1); // bypass: everything falls through
      else if (isFailed) flow = 0;
      else flow = served * e.w;
      edgeFlow[e.id] = flow;
    });
    state[id] = { util, capacity };
  });

  const downstream = reach([...failed], fwd);
  const upstream = reach([...failed], back);
  const lat = {};
  const status = {};
  nodes.forEach((n) => {
    const s = state[n.id];
    let ms = n.lat * (1 + 3 * Math.pow(Math.min(s.util, 1), 4));
    let st = 'ok';
    if (s.util > 1) {
      ms = n.lat * (4 + Math.min(s.util - 1, 4) * 2);
      st = 'saturated';
    } else if (s.util > 0.7) st = 'hot';
    if (failed.has(n.id)) {
      ms = n.softFail ? Math.min(n.lat, 5) : TIMEOUT_MS;
      st = 'failed';
    } else if (downstream.has(n.id)) st = s.util > 1 ? 'saturated' : 'impacted';
    else if (upstream.has(n.id)) st = s.util > 1 ? 'saturated' : 'retrying';
    lat[n.id] = ms;
    status[n.id] = st;
  });

  // slowest path (longest weighted path over the DAG)
  const best = {};
  const prev = {};
  order.forEach((id) => {
    let b = 0;
    let p = null;
    pback[id].forEach((u) => {
      if (best[u] !== undefined && best[u] > b) {
        b = best[u];
        p = u;
      }
    });
    best[id] = b + lat[id];
    prev[id] = p;
  });
  let end = null;
  nodes.forEach((n) => {
    if (end === null || best[n.id] > best[end]) end = n.id;
  });
  const path = [];
  let cur = end;
  let hop = 0;
  while (cur && hop++ < 200) {
    path.unshift(cur);
    cur = prev[cur];
  }
  const pathEdges = new Set();
  for (let i = 0; i < path.length - 1; i++) {
    valid.forEach((e) => {
      if (!e.async && e.from === path[i] && e.to === path[i + 1]) pathEdges.add(e.id);
    });
  }
  const bottlenecks = nodes
    .filter((n) => n.kind !== 'client')
    .map((n) => ({ id: n.id, label: n.label, util: state[n.id].util }))
    .sort((a, b) => b.util - a.util);

  return {
    load,
    util: Object.fromEntries(nodes.map((n) => [n.id, state[n.id].util])),
    lat,
    status,
    edgeFlow,
    path,
    pathEdges,
    pathMs: end ? best[end] : 0,
    bottlenecks,
    blast: { failed: [...failed], downstream: [...downstream], upstream: [...upstream] },
  };
}

/** Guided-build view: hide nodes with stage > current stage, bridge edges across hidden nodes. */
export function visibleGraph(nodes, edges, stage, enabled) {
  if (!enabled) return { nodes, edges };
  const vis = new Set(nodes.filter((n) => (n.stage ?? 1) <= stage).map((n) => n.id));
  const out = {};
  edges.forEach((e) => {
    (out[e.from] = out[e.from] || []).push(e);
  });
  const result = [];
  const seen = new Set();
  nodes.forEach((n) => {
    if (!vis.has(n.id)) return;
    const stack = (out[n.id] || []).map((e) => ({ e, w: e.w, async: e.async, hops: 0, first: e }));
    let guard = 0;
    while (stack.length && guard++ < 500) {
      const cur = stack.pop();
      const to = cur.e.to;
      if (vis.has(to)) {
        if (cur.hops === 0) {
          if (!seen.has(cur.e.id)) {
            seen.add(cur.e.id);
            result.push(cur.e);
          }
        } else {
          const id = `v_${n.id}_${to}`;
          if (!seen.has(id)) {
            seen.add(id);
            result.push({
              id,
              from: n.id,
              to,
              w: cur.w,
              label: cur.async ? '~bridged' : '',
              async: cur.async,
              virtual: true,
            });
          }
        }
      } else {
        (out[to] || []).forEach((e2) =>
          stack.push({ e: e2, w: cur.w * e2.w, async: cur.async || e2.async, hops: cur.hops + 1 })
        );
      }
    }
  });
  return { nodes: nodes.filter((n) => vis.has(n.id)), edges: result };
}

const safe = (id) => 'n_' + id.replace(/[^a-zA-Z0-9]/g, '_');

export function toMermaid(nodes, edges) {
  const lines = ['flowchart LR'];
  nodes.forEach((n) =>
    lines.push(
      `  ${safe(n.id)}["${n.label.replace(/"/g, "'")} (${KINDS[n.kind]?.label || n.kind})"]`
    )
  );
  edges.forEach((e) => {
    if (!nodes.some((n) => n.id === e.from) || !nodes.some((n) => n.id === e.to)) return;
    const lab = e.label || (e.w !== 1 ? `${Math.round(e.w * 100)}%` : '');
    lines.push(
      lab ? `  ${safe(e.from)} -->|${lab}| ${safe(e.to)}` : `  ${safe(e.from)} --> ${safe(e.to)}`
    );
  });
  return lines.join('\n');
}

export function toJson(bp, nodes, edges, pos, qps, sim) {
  return JSON.stringify(
    {
      schema: 'commandatlas.system-design/v1',
      blueprint: bp.id,
      title: bp.title,
      qps: Math.round(qps),
      slowestPath: { ms: Math.round(sim.pathMs), nodes: sim.path },
      nodes: nodes.map((n) => ({
        id: n.id,
        label: n.label,
        kind: n.kind,
        replicas: n.rep || 1,
        x: Math.round(pos[n.id]?.x ?? 0),
        y: Math.round(pos[n.id]?.y ?? 0),
        commandRefs: n.commandRefs || [],
        errorRefs: n.errorRefs || [],
        taskRefs: n.taskRefs || [],
        workflowRefs: n.workflowRefs || [],
        visualRefs: n.visualRefs || [],
        sandboxRef: n.sandboxRef || null,
      })),
      edges: edges.map((e) => ({ from: e.from, to: e.to, weight: e.w, label: e.label })),
    },
    null,
    2
  );
}

export function fmtQps(q) {
  if (q >= 1e6) return (q / 1e6).toFixed(q >= 1e7 ? 0 : 1).replace(/\.0$/, '') + 'M';
  if (q >= 1e3) return (q / 1e3).toFixed(q >= 1e4 ? 0 : 1).replace(/\.0$/, '') + 'k';
  return String(Math.round(q));
}

export const sliderToQps = (v) => Math.round(Math.pow(10, 2 + (v / 100) * 5)); // 100 .. 10M
export const qpsToSlider = (q) =>
  Math.max(0, Math.min(100, ((Math.log10(Math.max(100, q)) - 2) / 5) * 100));

export function fmtMs(ms) {
  if (ms >= 1000) return (ms / 1000).toFixed(1) + 's';
  return Math.round(ms) + 'ms';
}
