/**
 * Deterministic `git-graph` visualizer engine.
 * Pure state machine: (state, op) -> newState.
 * Never mutates input state; no randomness or wall-clock dependencies.
 */

function cloneState(state) {
  return {
    commits: state.commits.map((c) => ({ ...c, parents: [...c.parents] })),
    branches: { ...state.branches },
    lanes: { ...state.lanes },
    head: { ...state.head },
    nextNum: state.nextNum,
    nextLane: state.nextLane,
    lastCommand: state.lastCommand,
  };
}

function getCommitMap(commits) {
  return new Map(commits.map((c) => [c.id, c]));
}

function getAncestors(commitId, commitMap) {
  const seen = new Set();
  const stack = commitId ? [commitId] : [];
  while (stack.length > 0) {
    const id = stack.pop();
    if (seen.has(id)) continue;
    seen.add(id);
    const c = commitMap.get(id);
    if (c && Array.isArray(c.parents)) {
      for (const p of c.parents) stack.push(p);
    }
  }
  return seen;
}

function resolveRef(state, token) {
  if (!token) return state.head.commitId;
  if (token === 'HEAD') return state.head.commitId;
  const tildeMatch = token.match(/^HEAD~(\d+)$/);
  if (tildeMatch) {
    let steps = Number(tildeMatch[1]);
    let cur = state.head.commitId;
    const map = getCommitMap(state.commits);
    while (steps > 0 && cur) {
      const c = map.get(cur);
      cur = c && c.parents.length > 0 ? c.parents[0] : null;
      steps -= 1;
    }
    if (!cur) throw new Error(`Cannot resolve ${token}`);
    return cur;
  }
  if (state.branches[token]) return state.branches[token];
  if (state.commits.some((c) => c.id === token)) return token;
  throw new Error(`Unknown ref or commit "${token}"`);
}

function stripQuotes(s) {
  if (!s) return '';
  return s.replace(/^["']|["']$/g, '');
}

function parseQuotedMessage(opStr, fallback) {
  const m = opStr.match(/-m\s+("([^"]*)"|'([^']*)'|(\S+))/);
  if (m) return m[2] ?? m[3] ?? m[4] ?? fallback;
  const q = opStr.match(/["']([^"']+)["']/);
  if (q) return q[1];
  return fallback;
}

function allocateLane(state, branchName) {
  if (state.lanes[branchName] !== undefined) return state.lanes[branchName];
  const lane = state.nextLane;
  state.lanes[branchName] = lane;
  state.nextLane += 1;
  return lane;
}

export function createInitialState() {
  return {
    commits: [
      {
        id: 'c1',
        msg: 'init repo',
        branch: 'main',
        parents: [],
        lane: 0,
        order: 0,
      },
    ],
    branches: { main: 'c1' },
    lanes: { main: 0 },
    head: { type: 'branch', ref: 'main', commitId: 'c1' },
    nextNum: 2,
    nextLane: 1,
    lastCommand: 'git init',
  };
}

export function step(prevState, opStr) {
  const raw = String(opStr || '').trim();
  if (!raw) throw new Error('Operation cannot be empty');

  const normalized = raw.replace(/^git\s+/, '');
  const parts = normalized.split(/\s+/);
  const cmd = parts[0];

  if (cmd === 'init') {
    const msg = parseQuotedMessage(normalized, 'init repo');
    const st = createInitialState();
    st.commits[0].msg = msg;
    st.lastCommand = `git init`;
    return st;
  }

  const next = cloneState(prevState || createInitialState());

  if (cmd === 'commit') {
    const id = `c${next.nextNum}`;
    const branchName = next.head.type === 'branch' ? next.head.ref : 'detached';
    const lane = next.head.type === 'branch' ? allocateLane(next, branchName) : 0;
    const msg = parseQuotedMessage(normalized, `commit ${id}`);
    next.commits.push({
      id,
      msg,
      branch: branchName,
      parents: next.head.commitId ? [next.head.commitId] : [],
      lane,
      order: next.commits.length,
    });
    if (next.head.type === 'branch') {
      next.branches[next.head.ref] = id;
    }
    next.head.commitId = id;
    next.nextNum += 1;
    next.lastCommand = `git commit -m "${msg}"`;
    return next;
  }

  if (cmd === 'branch') {
    const name = stripQuotes(parts[1]);
    if (!name) throw new Error('branch requires a branch name');
    if (next.branches[name]) throw new Error(`Branch "${name}" already exists`);
    next.branches[name] = next.head.commitId;
    allocateLane(next, name);
    next.lastCommand = `git branch ${name}`;
    return next;
  }

  if (cmd === 'checkout' || cmd === 'switch') {
    const isCreate = parts[1] === '-b' || parts[1] === '-c';
    const target = stripQuotes(isCreate ? parts[2] : parts[1]);
    if (!target) throw new Error(`${cmd} requires a target`);

    if (isCreate) {
      if (next.branches[target]) throw new Error(`Branch "${target}" already exists`);
      next.branches[target] = next.head.commitId;
      allocateLane(next, target);
      next.head = { type: 'branch', ref: target, commitId: next.head.commitId };
      next.lastCommand = `git ${cmd} ${parts[1]} ${target}`;
      return next;
    }

    if (next.branches[target]) {
      next.head = { type: 'branch', ref: target, commitId: next.branches[target] };
      next.lastCommand = `git ${cmd} ${target}`;
      return next;
    }

    const commitId = resolveRef(next, target);
    next.head = { type: 'detached', ref: null, commitId };
    next.lastCommand = `git ${cmd} ${target}`;
    return next;
  }

  if (cmd === 'merge') {
    const noFf = parts.includes('--no-ff');
    const targetBranch = stripQuotes(parts.find((p, i) => i > 0 && p !== '--no-ff'));
    if (!targetBranch || !next.branches[targetBranch]) {
      throw new Error(`Unknown branch "${targetBranch}" for merge`);
    }
    if (next.head.type !== 'branch') {
      throw new Error('Cannot merge onto detached HEAD');
    }

    const currentBranch = next.head.ref;
    const currentTip = next.head.commitId;
    const sourceTip = next.branches[targetBranch];
    const map = getCommitMap(next.commits);
    const sourceAncestors = getAncestors(sourceTip, map);

    // Fast-forward if currentTip is an ancestor of sourceTip and --no-ff not set
    if (!noFf && sourceAncestors.has(currentTip) && currentTip !== sourceTip) {
      next.branches[currentBranch] = sourceTip;
      next.head.commitId = sourceTip;
      next.lastCommand = `git merge ${targetBranch}`;
      return next;
    }

    const id = `c${next.nextNum}`;
    const lane = allocateLane(next, currentBranch);
    next.commits.push({
      id,
      msg: `merge ${targetBranch}`,
      branch: currentBranch,
      parents: [currentTip, sourceTip],
      lane,
      order: next.commits.length,
    });
    next.branches[currentBranch] = id;
    next.head.commitId = id;
    next.nextNum += 1;
    next.lastCommand = noFf ? `git merge --no-ff ${targetBranch}` : `git merge ${targetBranch}`;
    return next;
  }

  if (cmd === 'rebase') {
    const ontoBranch = stripQuotes(parts[1]);
    if (!ontoBranch || !next.branches[ontoBranch]) {
      throw new Error(`Unknown branch "${ontoBranch}" for rebase`);
    }
    if (next.head.type !== 'branch') {
      throw new Error('Cannot rebase detached HEAD');
    }

    const currentBranch = next.head.ref;
    const currentTip = next.head.commitId;
    const ontoTip = next.branches[ontoBranch];
    const map = getCommitMap(next.commits);
    const ontoAncestors = getAncestors(ontoTip, map);

    // Collect first-parent chain of current branch back until an ancestor of ontoTip
    const toReplay = [];
    let cur = currentTip;
    while (cur && !ontoAncestors.has(cur)) {
      const c = map.get(cur);
      if (!c) break;
      toReplay.unshift(c);
      cur = c.parents[0] || null;
    }

    let parentId = ontoTip;
    const lane = allocateLane(next, currentBranch);
    for (const orig of toReplay) {
      const id = `c${next.nextNum}`;
      next.commits.push({
        id,
        msg: orig.msg,
        branch: currentBranch,
        parents: [parentId],
        lane,
        order: next.commits.length,
        rebasedFrom: orig.id,
      });
      parentId = id;
      next.nextNum += 1;
    }

    next.branches[currentBranch] = parentId;
    next.head.commitId = parentId;
    next.lastCommand = `git rebase ${ontoBranch}`;
    return next;
  }

  if (cmd === 'reset') {
    const hard = parts.includes('--hard');
    const targetToken = stripQuotes(parts.find((p, i) => i > 0 && p !== '--hard') || 'HEAD');
    const targetId = resolveRef(next, targetToken);
    if (next.head.type === 'branch') {
      next.branches[next.head.ref] = targetId;
    }
    next.head.commitId = targetId;
    next.lastCommand = hard ? `git reset --hard ${targetToken}` : `git reset ${targetToken}`;
    return next;
  }

  if (cmd === 'cherry-pick') {
    const srcToken = stripQuotes(parts[1]);
    const srcId = resolveRef(next, srcToken);
    const map = getCommitMap(next.commits);
    const src = map.get(srcId);
    if (!src) throw new Error(`Commit "${srcToken}" not found`);

    const id = `c${next.nextNum}`;
    const branchName = next.head.type === 'branch' ? next.head.ref : 'detached';
    const lane = next.head.type === 'branch' ? allocateLane(next, branchName) : 0;
    next.commits.push({
      id,
      msg: src.msg,
      branch: branchName,
      parents: [next.head.commitId],
      lane,
      order: next.commits.length,
      cherryPickedFrom: src.id,
    });
    if (next.head.type === 'branch') {
      next.branches[next.head.ref] = id;
    }
    next.head.commitId = id;
    next.nextNum += 1;
    next.lastCommand = `git cherry-pick ${srcToken}`;
    return next;
  }

  throw new Error(`Unsupported git-graph operation: "${raw}"`);
}

export function getReachableCommitIds(state) {
  const map = getCommitMap(state.commits);
  const reachable = new Set();
  const tips = [...Object.values(state.branches), state.head.commitId].filter(Boolean);
  for (const tip of tips) {
    for (const id of getAncestors(tip, map)) {
      reachable.add(id);
    }
  }
  return reachable;
}

export function describeState(state) {
  const branchList = Object.entries(state.branches)
    .map(([b, cid]) => `${b}@${cid}`)
    .join(', ');
  const headLabel =
    state.head.type === 'branch'
      ? `HEAD -> ${state.head.ref} (${state.head.commitId})`
      : `HEAD detached at ${state.head.commitId}`;
  const reachable = getReachableCommitIds(state);
  const activeCount = reachable.size;
  const orphanedCount = state.commits.length - activeCount;
  return orphanedCount > 0
    ? `${headLabel}. Branches: ${branchList}. ${activeCount} reachable, ${orphanedCount} orphaned.`
    : `${headLabel}. Branches: ${branchList}. ${activeCount} commit(s).`;
}

export function getGitSceneGraph(state) {
  const reachable = getReachableCommitIds(state);
  const branchesAtCommit = new Map();
  for (const [bName, cid] of Object.entries(state.branches)) {
    if (!branchesAtCommit.has(cid)) branchesAtCommit.set(cid, []);
    branchesAtCommit.get(cid).push(bName);
  }

  const total = Math.max(1, state.commits.length);
  const nodes = state.commits.map((c, idx) => {
    const x3d = (idx - (total - 1) / 2) * 1.35;
    const y3d = -c.lane * 1.25;
    const z3d = c.lane * 0.45;
    return {
      ...c,
      index: idx,
      isHead: state.head.commitId === c.id,
      isOrphaned: !reachable.has(c.id),
      branchLabels: branchesAtCommit.get(c.id) || [],
      position: [x3d, y3d, z3d],
    };
  });

  const nodeMap = new Map(nodes.map((n) => [n.id, n]));
  const edges = [];
  for (const node of nodes) {
    node.parents.forEach((pid, pIdx) => {
      const parent = nodeMap.get(pid);
      if (!parent) return;
      edges.push({
        id: `${pid}->${node.id}`,
        from: parent,
        to: node,
        isMergeEdge: pIdx > 0,
        isOrphaned: node.isOrphaned,
      });
    });
  }

  return {
    nodes,
    edges,
    head: state.head,
    branches: state.branches,
  };
}

export const gitGraphEngine = {
  id: 'git-graph',
  label: 'Git Commit Graph',
  createInitialState,
  step,
  describeState,
  getSceneGraph: getGitSceneGraph,
};
