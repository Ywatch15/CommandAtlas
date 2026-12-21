// helpers.js — tiny DSL used by every git-*.js scenario file.
//
// Coordinate model (3D):
//   col   -> X axis  (time, left = older)
//   lane  -> Z axis  (parallel branches)
//   layer -> Y axis  (1 = remote, 0 = repository, -1 = index, -2 = working tree)

export const LANE_COLORS = ['#38bdf8', '#f472b6', '#fbbf24', '#34d399', '#a78bfa', '#fb7185'];

export const KIND_COLORS = {
  commit: '#38bdf8',
  remote: '#2dd4bf',
  staged: '#34d399',
  work: '#fb923c',
  untracked: '#94a3b8',
  tracked: '#60a5fa',
  stash: '#c084fc',
  note: '#22d3ee',
};

export const STATE_COLORS = {
  good: '#4ade80',
  bad: '#f87171',
  test: '#facc15',
};

export const REF_COLORS = {
  branch: '#34d399',
  head: '#f472b6',
  remote: '#2dd4bf',
  tag: '#fbbf24',
  stash: '#c084fc',
  info: '#94a3b8',
};

export const DEFAULT_LAYER_NAMES = {
  2: 'layer 2',
  1: 'remote (origin)',
  0: 'repository · commit graph',
  '-1': 'index · staging area',
  '-2': 'working tree',
};

const mk =
  (kind, layer, extra = {}) =>
  (id, parents = [], col = 0, lane = 0, o = {}) => ({
    id,
    kind,
    parents,
    col,
    lane,
    layer,
    ...extra,
    ...o,
  });

// --- node builders -------------------------------------------------------
export const commit = mk('commit', 0);
export const remoteCommit = mk('commit', 1, { remote: true });
export const staged = mk('staged', -1);
export const work = mk('work', -2);
export const untracked = mk('untracked', -2);
export const tracked = mk('tracked', -2);
export const stash = mk('stash', 0);
export const note = (id, parents, col, lane, layer = 0, o = {}) => ({
  id,
  kind: 'note',
  parents,
  col,
  lane,
  layer,
  ...o,
});

// --- ref builders (labels that float above a node) -----------------------
export const ref = (name, at, kind = 'branch', id = name) => ({ id, name, at, kind });
export const branch = (name, at, id) => ref(name, at, 'branch', id);
export const head = (at, name = 'HEAD', id = 'HEAD') => ref(name, at, 'head', id);
export const tag = (name, at, id) => ref(name, at, 'tag', id);
export const remoteRef = (name, at, id) => ref(name, at, 'remote', id);

// --- step / scenario -----------------------------------------------------
export const step = (title, cmd, caption, nodes, refs = []) => ({
  title,
  cmd,
  caption,
  nodes,
  refs,
});

export const scenario = (meta, steps) => ({ ...meta, steps });
