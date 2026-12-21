/**
 * Deterministic `process-tree` visualizer engine.
 * Pure state machine: (state, op) -> newState.
 * Models Unix PIDs, PPIDs, PGIDs, process states (R/S/T/Z/X),
 * group signaling (kill -- -PGID), pkill -P, orphan reparenting to PID 1,
 * and zombie reaping.
 */

function cloneState(state) {
  return {
    processes: state.processes.map((p) => ({ ...p })),
    nextPid: state.nextPid,
    lastCommand: state.lastCommand,
    lastSignaled: [...(state.lastSignaled || [])],
  };
}

function parseKvArgs(parts) {
  const opts = {};
  for (const part of parts) {
    const eq = part.indexOf('=');
    if (eq > 0) {
      opts[part.slice(0, eq)] = part.slice(eq + 1);
    }
  }
  return opts;
}

function reparentOrphans(processes, exitedPid) {
  for (const p of processes) {
    if (p.ppid === exitedPid && p.state !== 'X') {
      p.ppid = 1;
      p.reparented = true;
    }
  }
}

export function createInitialState() {
  return {
    processes: [
      {
        pid: 1,
        ppid: 0,
        pgid: 1,
        name: 'systemd',
        state: 'S',
        reparented: false,
      },
    ],
    nextPid: 100,
    lastCommand: 'pstree -p 1',
    lastSignaled: [],
  };
}

export function step(prevState, opStr) {
  const raw = String(opStr || '').trim();
  if (!raw) throw new Error('Operation cannot be empty');
  const parts = raw.split(/\s+/);
  const cmd = parts[0];

  if (cmd === 'init') {
    const rootName = parts[1] || 'systemd';
    const st = createInitialState();
    st.processes[0].name = rootName;
    st.lastCommand = `pstree -p 1`;
    return st;
  }

  const next = cloneState(prevState || createInitialState());
  next.lastSignaled = [];

  if (cmd === 'spawn' || cmd === 'setsid') {
    const name = parts[1];
    if (!name) throw new Error(`${cmd} requires a process name`);
    const opts = parseKvArgs(parts.slice(2));
    const ppid = opts.ppid !== undefined ? Number(opts.ppid) : 1;
    const parent = next.processes.find((p) => p.pid === ppid && p.state !== 'X');
    if (!parent) throw new Error(`Parent PID ${ppid} does not exist or is exited`);

    const pid = opts.pid !== undefined ? Number(opts.pid) : next.nextPid;
    if (opts.pid === undefined) next.nextPid += 1;
    else next.nextPid = Math.max(next.nextPid, pid + 1);

    let pgid = parent.pgid;
    if (cmd === 'setsid' || opts.pgid === 'new') {
      pgid = pid;
    } else if (opts.pgid !== undefined) {
      pgid = Number(opts.pgid);
    }

    const procState = opts.state || 'R';
    if (!['R', 'S', 'T', 'Z'].includes(procState)) {
      throw new Error(`Invalid process state "${procState}"`);
    }

    next.processes.push({
      pid,
      ppid,
      pgid,
      name,
      state: procState,
      reparented: false,
    });
    next.lastSignaled = [pid];
    next.lastCommand =
      cmd === 'setsid' ? `setsid ${name} &` : `${name} & # pid=${pid} ppid=${ppid} pgid=${pgid}`;
    return next;
  }

  if (cmd === 'kill') {
    let sig = 'TERM';
    const targets = [];
    for (const tok of parts.slice(1)) {
      if (tok === '--') continue;
      if (
        tok.startsWith('-') &&
        /^-(9|TERM|KILL|STOP|CONT|HUP|SIGTERM|SIGKILL|SIGSTOP|SIGCONT|SIGHUP)$/i.test(tok)
      ) {
        sig = tok.slice(1).toUpperCase().replace(/^SIG/, '');
        if (sig === '9') sig = 'KILL';
      } else {
        targets.push(tok);
      }
    }
    if (targets.length === 0) throw new Error('kill requires a PID or -PGID target');

    const matchedPids = new Set();
    for (const t of targets) {
      const num = Number(t);
      if (Number.isNaN(num)) throw new Error(`Invalid kill target "${t}"`);
      if (num < 0) {
        const pgid = Math.abs(num);
        for (const p of next.processes) {
          if (p.pgid === pgid && p.state !== 'X') matchedPids.add(p.pid);
        }
      } else {
        const proc = next.processes.find((p) => p.pid === num && p.state !== 'X');
        if (!proc) throw new Error(`No active process with PID ${num}`);
        matchedPids.add(proc.pid);
      }
    }

    for (const p of next.processes) {
      if (!matchedPids.has(p.pid)) continue;
      if (sig === 'STOP') {
        p.state = 'T';
      } else if (sig === 'CONT') {
        p.state = 'R';
      } else if (sig === 'TERM' || sig === 'KILL' || sig === 'HUP') {
        if (p.pid === 1) throw new Error('Cannot terminate PID 1');
        p.state = 'X';
        reparentOrphans(next.processes, p.pid);
      }
    }

    next.lastSignaled = Array.from(matchedPids);
    next.lastCommand = raw;
    return next;
  }

  if (cmd === 'pkill') {
    const pIdx = parts.indexOf('-P');
    if (pIdx !== -1 && parts[pIdx + 1]) {
      const ppid = Number(parts[pIdx + 1]);
      const matched = next.processes.filter((p) => p.ppid === ppid && p.state !== 'X');
      for (const p of matched) {
        p.state = 'X';
        reparentOrphans(next.processes, p.pid);
      }
      next.lastSignaled = matched.map((p) => p.pid);
      next.lastCommand = raw;
      return next;
    }

    const pattern = parts[parts.length - 1];
    const matched = next.processes.filter(
      (p) => p.state !== 'X' && p.pid !== 1 && p.name.includes(pattern)
    );
    for (const p of matched) {
      p.state = 'X';
      reparentOrphans(next.processes, p.pid);
    }
    next.lastSignaled = matched.map((p) => p.pid);
    next.lastCommand = raw;
    return next;
  }

  if (cmd === 'zombie') {
    const pid = Number(parts[1]);
    const proc = next.processes.find((p) => p.pid === pid && p.state !== 'X');
    if (!proc) throw new Error(`No active process with PID ${parts[1]}`);
    proc.state = 'Z';
    next.lastSignaled = [pid];
    next.lastCommand = `ps -eo pid,ppid,stat,comm # ${pid} -> Z+ <defunct>`;
    return next;
  }

  if (cmd === 'reap') {
    const ppid = Number(parts[1]);
    const zombies = next.processes.filter((p) => p.ppid === ppid && p.state === 'Z');
    for (const z of zombies) {
      z.state = 'X';
    }
    next.lastSignaled = zombies.map((z) => z.pid);
    next.lastCommand = `wait # reaped ${zombies.length} zombie(s) of PID ${ppid}`;
    return next;
  }

  throw new Error(`Unsupported process-tree operation: "${raw}"`);
}

export function describeState(state) {
  const active = state.processes.filter((p) => p.state !== 'X');
  const counts = { R: 0, S: 0, T: 0, Z: 0 };
  const pgids = new Set();
  for (const p of active) {
    counts[p.state] = (counts[p.state] || 0) + 1;
    pgids.add(p.pgid);
  }
  const orphans = active.filter((p) => p.reparented).length;
  const parts = [];
  if (counts.R) parts.push(`${counts.R} running`);
  if (counts.S) parts.push(`${counts.S} sleeping`);
  if (counts.T) parts.push(`${counts.T} stopped`);
  if (counts.Z) parts.push(`${counts.Z} zombie`);
  const orphanNote = orphans > 0 ? ` ${orphans} reparented to PID 1.` : '';
  return `${active.length} active process(es) (${parts.join(', ') || 'none'}) across ${pgids.size} PGID(s).${orphanNote}`;
}

export function getProcessSceneGraph(state) {
  const procMap = new Map(state.processes.map((p) => [p.pid, p]));
  const childrenMap = new Map();
  for (const p of state.processes) {
    if (!childrenMap.has(p.ppid)) childrenMap.set(p.ppid, []);
    childrenMap.get(p.ppid).push(p);
  }

  // BFS/DFS depth & deterministic horizontal order
  const ordered = [];
  const walk = (pid, depth) => {
    const p = procMap.get(pid);
    if (!p) return;
    ordered.push({ ...p, depth });
    const kids = childrenMap.get(pid) || [];
    for (const k of kids) walk(k.pid, depth + 1);
  };
  walk(1, 0);

  // Include any processes whose ppid is 0 or not in tree
  for (const p of state.processes) {
    if (!ordered.some((o) => o.pid === p.pid)) {
      ordered.push({ ...p, depth: 1 });
    }
  }

  // Group by depth to assign x positions
  const byDepth = new Map();
  for (const n of ordered) {
    if (!byDepth.has(n.depth)) byDepth.set(n.depth, []);
    byDepth.get(n.depth).push(n);
  }

  const maxDepth = Math.max(0, ...ordered.map((n) => n.depth));
  const nodes = ordered.map((n) => {
    const siblings = byDepth.get(n.depth) || [n];
    const idxInDepth = siblings.indexOf(n);
    const x3d = (idxInDepth - (siblings.length - 1) / 2) * 1.75;
    const y3d = (maxDepth / 2 - n.depth) * 1.45;
    const z3d = n.state === 'X' ? -0.5 : 0;
    return {
      ...n,
      idxInDepth,
      siblingsAtDepth: siblings.length,
      position: [x3d, y3d, z3d],
    };
  });

  const nodeMap = new Map(nodes.map((n) => [n.pid, n]));
  const edges = [];
  for (const n of nodes) {
    if (n.ppid && nodeMap.has(n.ppid)) {
      const parent = nodeMap.get(n.ppid);
      edges.push({
        id: `${n.ppid}->${n.pid}`,
        from: parent,
        to: n,
        isExited: n.state === 'X',
        isReparented: Boolean(n.reparented),
      });
    }
  }

  return { nodes, edges, maxDepth };
}

export const processTreeEngine = {
  id: 'process-tree',
  label: 'Process & Signal Tree',
  createInitialState,
  step,
  describeState,
  getSceneGraph: getProcessSceneGraph,
};
