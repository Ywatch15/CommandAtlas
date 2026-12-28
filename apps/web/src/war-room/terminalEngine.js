// Pure JS command evaluator + state transitions for the CommandAtlas War-Room.
// Nothing here touches the DOM, timers or storage. execute() clones the incoming
// state, mutates the clone and returns it together with the lines to print.

import { getScenario } from './scenarios';

const clone = (o) => JSON.parse(JSON.stringify(o));

export const STEPS = [
  { key: 'diagnose', label: 'Diagnose' },
  { key: 'isolate', label: 'Isolate' },
  { key: 'fix', label: 'Fix' },
  { key: 'verify', label: 'Verify' },
];

export const HINT_COSTS = [25, 50, 100];

export const RANKS = [
  { id: 'S+', label: 'S+ Staff SRE', min: 850 },
  { id: 'A', label: 'A Senior', min: 600 },
  { id: 'B', label: 'B On-Call', min: 0 },
];

const CLOCK_BASE = Date.UTC(2025, 2, 14, 10, 2, 0);

const GENERIC_NAMES = [
  'help',
  'clear',
  'pwd',
  'cd',
  'ls',
  'cat',
  'echo',
  'whoami',
  'id',
  'hostname',
  'date',
  'uptime',
  'history',
  'head',
  'tail',
  'grep',
  'wc',
  'sort',
  'uniq',
  'tee',
  'touch',
  'mkdir',
  'rm',
  'cp',
  'mv',
  'chmod',
  'stat',
  'sed',
  'free',
  'ps',
  'df',
  'man',
  'tldr',
  'which',
  'uname',
  'find',
  'lsattr',
  'chattr',
  'hint',
  'exit',
  'true',
  'false',
  'export',
];

const KNOWN_REAL = [
  'top',
  'htop',
  'vi',
  'vim',
  'nano',
  'less',
  'more',
  'awk',
  'cut',
  'xargs',
  'tar',
  'ip',
  'ping',
  'dig',
  'nc',
  'wget',
  'scp',
  'rsync',
  'chown',
  'chgrp',
  'ln',
  'journalctl',
  'systemctl',
  'docker',
  'kubectl',
  'git',
  'ssh',
  'ssh-keygen',
  'ssh-add',
  'lsof',
  'ss',
  'netstat',
  'curl',
  'kill',
  'pkill',
  'killall',
  'fuser',
  'du',
  'truncate',
  'mount',
  'umount',
  'sudo',
  'apt',
  'yum',
  'dmesg',
  'strace',
  'logrotate',
  'iostat',
  'vmstat',
  'tr',
  'tree',
  'diff',
  'make',
  'npm',
  'node',
  'python3',
  'helm',
];

/* ------------------------------------------------------------------ */
/* formatting helpers                                                  */
/* ------------------------------------------------------------------ */

export function fmtDuration(ms) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
}

function table(rows, gap = 2) {
  const w = [];
  rows.forEach((r) =>
    r.forEach((c, i) => {
      w[i] = Math.max(w[i] || 0, String(c).length);
    })
  );
  return rows
    .map((r) =>
      r.map((c, i) => (i === r.length - 1 ? String(c) : String(c).padEnd(w[i] + gap))).join('')
    )
    .join('\n');
}

function human(n) {
  const units = ['B', 'K', 'M', 'G', 'T'];
  let v = n;
  let i = 0;
  while (v >= 1024 && i < units.length - 1) {
    v /= 1024;
    i += 1;
  }
  if (i === 0) return String(Math.round(v));
  return (v >= 10 ? Math.round(v) : Math.round(v * 10) / 10) + units[i];
}

function permString(e) {
  const m = (e.m || '0644').slice(-3);
  const bits = m.split('').map((d) => {
    const n = parseInt(d, 8);
    return (n & 4 ? 'r' : '-') + (n & 2 ? 'w' : '-') + (n & 1 ? 'x' : '-');
  });
  return (e.t === 'd' ? 'd' : '-') + bits.join('');
}

function sizeOf(e) {
  if (e.s !== undefined) return e.s;
  if (e.t === 'd') return 4096;
  return (e.c || '').length;
}

/* ------------------------------------------------------------------ */
/* paths                                                               */
/* ------------------------------------------------------------------ */

function normPath(p) {
  const parts = [];
  for (const seg of p.split('/')) {
    if (!seg || seg === '.') continue;
    if (seg === '..') parts.pop();
    else parts.push(seg);
  }
  return '/' + parts.join('/');
}

function absPath(state, p) {
  let q = p === '' ? '.' : p;
  if (q === '~') q = state.home;
  else if (q.startsWith('~/')) q = state.home + q.slice(1);
  if (!q.startsWith('/')) q = state.cwd + '/' + q;
  return normPath(q);
}

function childNames(fs, dir) {
  const prefix = dir === '/' ? '/' : dir + '/';
  const out = [];
  for (const k of Object.keys(fs)) {
    if (k === dir || !k.startsWith(prefix)) continue;
    const rest = k.slice(prefix.length);
    if (rest && !rest.includes('/')) out.push(rest);
  }
  return out.sort();
}

function baseName(p) {
  return p === '/' ? '/' : p.slice(p.lastIndexOf('/') + 1);
}
function dirName(p) {
  return p.slice(0, p.lastIndexOf('/')) || '/';
}

/* ------------------------------------------------------------------ */
/* tokenizer                                                           */
/* ------------------------------------------------------------------ */

function tokenize(input) {
  const toks = [];
  let cur = '';
  let has = false;
  let quoted = false;
  let q = null;
  const push = () => {
    if (has) toks.push({ t: 'w', v: cur, quoted });
    cur = '';
    has = false;
    quoted = false;
  };
  for (let i = 0; i < input.length; i += 1) {
    const c = input[i];
    if (q) {
      if (c === q) q = null;
      else if (c === '\\' && q === '"' && i + 1 < input.length) cur += input[++i];
      else cur += c;
      continue;
    }
    if (c === '"' || c === "'") {
      q = c;
      has = true;
      quoted = true;
      continue;
    }
    if (c === '\\' && i + 1 < input.length) {
      cur += input[++i];
      has = true;
      continue;
    }
    if (/\s/.test(c)) {
      push();
      continue;
    }
    if (c === '|' || c === '&' || c === ';' || c === '>') {
      if (c === '>' && cur === '2' && has && !quoted) {
        cur = '';
        has = false;
        if (input[i + 1] === '&' && input[i + 2] === '1') {
          toks.push({ t: 'op', v: '2>&1' });
          i += 2;
        } else toks.push({ t: 'op', v: '2>' });
        continue;
      }
      push();
      if (c === '&' && input[i + 1] === '&') {
        toks.push({ t: 'op', v: '&&' });
        i += 1;
      } else if (c === '|' && input[i + 1] === '|') {
        toks.push({ t: 'op', v: '||' });
        i += 1;
      } else if (c === '>' && input[i + 1] === '>') {
        toks.push({ t: 'op', v: '>>' });
        i += 1;
      } else if (c === '&') {
        /* background marker: ignore */
      } else toks.push({ t: 'op', v: c });
      continue;
    }
    cur += c;
    has = true;
  }
  if (q) return { error: 'unexpected EOF while looking for matching `' + q + "'" };
  push();
  return { toks };
}

/* ------------------------------------------------------------------ */
/* game lifecycle                                                      */
/* ------------------------------------------------------------------ */

export function createGame(id) {
  const sc = getScenario(id);
  const init = sc.init();
  return {
    id,
    user: init.user,
    host: init.host,
    home: init.home,
    cwd: init.cwd,
    fs: init.fs,
    procs: init.procs || [],
    s: init.s || {},
    progress: { diagnose: false, isolate: false, fix: false, verify: false },
    flags: {},
    commands: 0,
    cmdLog: [],
    hintsUsed: 0,
    penalty: 0,
    penalties: [],
    solved: false,
    resolvedMs: null,
    result: null,
  };
}

export function getIntro(state) {
  const sc = getScenario(state.id);
  return sc.intro.map((text) => ({
    kind: text.startsWith('!!') ? 'alert' : 'sys',
    text: text.replace(/^!!/, ''),
  }));
}

export function getMetrics(state) {
  return getScenario(state.id).metrics(state);
}

export function getHints(state) {
  return getScenario(state.id).hints.slice(0, state.hintsUsed);
}

export function revealHint(prev) {
  if (prev.solved || prev.hintsUsed >= 3) return { state: prev, hint: null };
  const state = clone(prev);
  const hint = getScenario(state.id).hints[state.hintsUsed];
  state.hintsUsed += 1;
  return { state, hint, cost: HINT_COSTS[state.hintsUsed - 1] };
}

export function computeResult(state, elapsedMs) {
  const sc = getScenario(state.id);
  const sec = elapsedMs / 1000;
  const hintCost = HINT_COSTS.slice(0, state.hintsUsed).reduce((a, b) => a + b, 0);
  let score = 1000;
  score -= hintCost;
  score -= state.penalty;
  score -= Math.max(0, Math.round(sec - sc.parSeconds));
  score -= Math.max(0, state.commands - sc.parCommands) * 8;
  score = Math.max(0, Math.round(score));
  let rank = RANKS.find((r) => score >= r.min);
  const cap = state.flags.rankCap;
  if (cap) {
    const capIdx = RANKS.findIndex((r) => r.id === cap);
    const idx = RANKS.indexOf(rank);
    if (idx < capIdx) rank = RANKS[capIdx];
  }
  return {
    score,
    rank: rank.id,
    rankLabel: rank.label,
    timeMs: Math.round(elapsedMs),
    commands: state.commands,
    hintsUsed: state.hintsUsed,
    hintCost,
    penalty: state.penalty,
  };
}

export function livePreviewScore(state, elapsedMs) {
  return computeResult(state, elapsedMs).score;
}

/* ------------------------------------------------------------------ */
/* execute                                                             */
/* ------------------------------------------------------------------ */

export function execute(prev, input, elapsedMs = 0) {
  const state = clone(prev);
  const lines = [];
  const raw = String(input || '').replace(/\s+$/, '');
  const out = { state, lines, clear: false, completed: false };
  if (!raw.trim()) return out;
  if (state.solved) {
    lines.push({
      kind: 'sys',
      text: 'Incident already resolved. Open the postmortem card or pick a new incident.',
    });
    return out;
  }
  const first = raw.trim().split(/\s+/)[0];
  if (!['clear', 'help', 'history', 'hint'].includes(first)) state.commands += 1;
  state.cmdLog.push(raw);

  const ev = [];
  const sc = getScenario(state.id);
  const res = runLine(state, sc, raw, ev, elapsedMs, lines);
  if (res.clear) out.clear = true;
  for (const e of ev) lines.push(e);

  if (state.progress.verify && !state.solved) {
    state.solved = true;
    state.resolvedMs = Math.round(elapsedMs);
    state.progress = { diagnose: true, isolate: true, fix: true, verify: true };
    state.result = computeResult(state, elapsedMs);
    lines.push({ kind: 'ok', text: '' });
    lines.push({
      kind: 'ok',
      text: '✔ INCIDENT RESOLVED — service healthy. Generating postmortem…',
    });
    out.completed = true;
  }
  return out;
}

function runLine(state, sc, raw, ev, elapsed, lines) {
  const tk = tokenize(raw);
  if (tk.error) {
    lines.push({ kind: 'err', text: 'bash: ' + tk.error });
    return {};
  }
  // split into groups by && || ;
  const groups = [];
  let cur = { op: null, toks: [] };
  for (const t of tk.toks) {
    if (t.t === 'op' && (t.v === '&&' || t.v === '||' || t.v === ';')) {
      groups.push(cur);
      cur = { op: t.v, toks: [] };
    } else cur.toks.push(t);
  }
  groups.push(cur);

  let lastCode = 0;
  let clear = false;
  for (const g of groups) {
    if (g.op === '&&' && lastCode !== 0) continue;
    if (g.op === '||' && lastCode === 0) continue;
    if (!g.toks.length) continue;
    // split into pipeline stages
    const stages = [[]];
    for (const t of g.toks) {
      if (t.t === 'op' && t.v === '|') stages.push([]);
      else stages[stages.length - 1].push(t);
    }
    let stdin = null;
    let errAcc = '';
    let res = { out: '', err: '', code: 0 };
    for (let i = 0; i < stages.length; i += 1) {
      res = execStage(state, sc, stages[i], stdin, ev, elapsed);
      if (res.clear) clear = true;
      if (i < stages.length - 1) {
        stdin = res.out || '';
        if (res.err) errAcc += (errAcc ? '\n' : '') + res.err;
      }
    }
    if (errAcc) res.err = errAcc + (res.err ? '\n' + res.err : '');
    if (res.out)
      res.out
        .replace(/\n+$/, '')
        .split('\n')
        .forEach((t) => lines.push({ kind: 'out', text: t }));
    if (res.err)
      res.err
        .replace(/\n+$/, '')
        .split('\n')
        .forEach((t) => lines.push({ kind: 'err', text: t }));
    lastCode = res.code || 0;
  }
  return { clear };
}

function globExpand(state, word) {
  if (!/[*?]/.test(word)) return [word];
  const idx = word.lastIndexOf('/');
  const dirPart = idx >= 0 ? word.slice(0, idx + 1) : '';
  const pat = word.slice(idx + 1);
  const dirAbs = absPath(state, dirPart || '.');
  if (!state.fs[dirAbs] || state.fs[dirAbs].t !== 'd') return [word];
  const re = new RegExp(
    '^' +
      pat
        .replace(/[.+^${}()|[\]\\]/g, '\\$&')
        .replace(/\*/g, '.*')
        .replace(/\?/g, '.') +
      '$'
  );
  const names = childNames(state.fs, dirAbs).filter(
    (n) => re.test(n) && (pat.startsWith('.') || !n.startsWith('.'))
  );
  return names.length ? names.map((n) => dirPart + n) : [word];
}

const FILTERS = ['grep', 'head', 'tail', 'wc', 'sort', 'uniq', 'cat', 'tee', 'sed'];

function execStage(state, sc, toks, stdin, ev, elapsed) {
  // redirects
  const redirs = { out: null, err: null };
  const words = [];
  for (let i = 0; i < toks.length; i += 1) {
    const t = toks[i];
    if (t.t === 'op') {
      if (t.v === '>' || t.v === '>>') {
        const target = toks[i + 1];
        if (!target)
          return { out: '', err: "bash: syntax error near unexpected token `newline'", code: 2 };
        redirs.out = { path: target.v, append: t.v === '>>' };
        i += 1;
      } else if (t.v === '2>') {
        const target = toks[i + 1];
        if (!target)
          return { out: '', err: "bash: syntax error near unexpected token `newline'", code: 2 };
        redirs.err = { path: target.v };
        i += 1;
      } else if (t.v === '2>&1') {
        redirs.err = { merge: true };
      }
      continue;
    }
    words.push(t);
  }
  let args = [];
  for (const w of words) {
    let v = w.v;
    if (!w.quoted) v = v.replace(/\$\{?HOME\}?/g, state.home).replace(/\$\{?USER\}?/g, state.user);
    if (!w.quoted && /[*?]/.test(v)) args.push(...globExpand(state, v));
    else args.push(v);
  }
  let sudo = false;
  while (args[0] === 'sudo') {
    sudo = true;
    args.shift();
    while (args[0] && args[0].startsWith('-') && ['-E', '-n', '-H', '-i', '-s'].includes(args[0]))
      args.shift();
  }
  // plain assignment / empty command with redirect => ':'
  if (!args.length) {
    if (redirs.out) args = [':'];
    else return { out: '', err: '', code: 0 };
  }
  const cmd = args.shift();

  const ctx = makeCtx(state, sc, ev, elapsed, cmd, args, stdin, sudo);
  let res;
  try {
    res = sc.handle ? sc.handle(ctx) : undefined;
    if (res === undefined)
      res = stdin !== null && FILTERS.includes(cmd) ? GENERIC[cmd](ctx) : undefined;
    if (res === undefined && GENERIC[cmd]) res = GENERIC[cmd](ctx);
    if (res === undefined) {
      if (cmd.includes('=') && !cmd.startsWith('=')) res = ctx.ok('');
      else if (KNOWN_REAL.includes(cmd)) {
        res = ctx.fail(
          cmd +
            ": exists on a real host but isn't simulated in this incident sandbox. Type 'help' to see what is.",
          127
        );
      } else res = ctx.fail('bash: ' + cmd + ': command not found', 127);
    }
    if (sc.afterCommand) sc.afterCommand(ctx, res);
  } catch (e) {
    res = ctx.fail('war-room: internal simulator error: ' + (e && e.message ? e.message : e), 70);
  }
  res.out = res.out || '';
  res.err = res.err || '';
  res.code = res.code || 0;

  // apply redirects
  if (redirs.err) {
    if (redirs.err.merge) {
      res.out += (res.out && res.err ? '\n' : '') + res.err;
      res.err = '';
    } else if (redirs.err.path === '/dev/null') res.err = '';
    else {
      const msg = ctx.write(redirs.err.path, res.err, false);
      if (msg) res.err = 'bash: ' + redirs.err.path + ': ' + msg;
      else res.err = '';
    }
  }
  if (redirs.out && !res.clear) {
    const data = res.out ? res.out.replace(/\n*$/, '\n') : '';
    const msg = ctx.write(redirs.out.path, data, redirs.out.append);
    if (msg) {
      res.err = (res.err ? res.err + '\n' : '') + 'bash: ' + redirs.out.path + ': ' + msg;
      res.code = 1;
    }
    res.out = '';
  }
  return res;
}

/* ------------------------------------------------------------------ */
/* ctx                                                                 */
/* ------------------------------------------------------------------ */

function makeCtx(state, sc, ev, elapsed, cmd, args, stdin, sudo) {
  const ctx = {
    state,
    sc,
    s: state.s,
    cmd,
    args,
    stdin,
    sudo,
    elapsed,
    user: state.user,
    host: state.host,
    home: state.home,
  };
  ctx.ok = (out = '') => ({ out, err: '', code: 0 });
  ctx.fail = (err, code = 1) => ({ out: '', err, code });
  ctx.table = table;
  ctx.human = human;
  ctx.abs = (p) => absPath(state, p);
  ctx.entry = (p) => state.fs[absPath(state, p)];
  ctx.isDir = (p) => {
    const e = state.fs[absPath(state, p)];
    return !!e && e.t === 'd';
  };
  ctx.children = (p) => childNames(state.fs, absPath(state, p));
  ctx.clock = () => new Date(CLOCK_BASE + elapsed);
  ctx.mark = (step) => {
    if (state.progress[step]) return;
    if (step === 'verify' && !state.progress.fix) return;
    state.progress[step] = true;
    const label = STEPS.find((x) => x.key === step).label;
    ev.push({ kind: 'sys', text: '✓ Objective complete: ' + label });
  };
  ctx.penalize = (points, reason, flag) => {
    state.penalty += points;
    state.penalties.push({ points, reason });
    if (flag) Object.assign(state.flags, flag);
    ev.push({ kind: 'warn', text: '⚠ −' + points + ' pts: ' + reason });
  };
  ctx.eperm = () => {
    if (sc.epermDiagnoses) ctx.mark('diagnose');
  };
  ctx.read = (p) => {
    const abs = absPath(state, p);
    const e = state.fs[abs];
    if (!e) return { error: 'No such file or directory' };
    if (e.t === 'd') return { error: 'Is a directory' };
    if (sc.onRead) sc.onRead(ctx, abs);
    return { content: e.c || '' };
  };
  ctx.write = (p, data, append) => {
    const abs = absPath(state, p);
    if (abs === '/dev/null') return null;
    if (sc.onWrite) {
      const hook = sc.onWrite(ctx, abs, data, append);
      if (hook === true) return null;
      if (typeof hook === 'string') return hook;
    }
    const e = state.fs[abs];
    if (e && e.t === 'd') return 'Is a directory';
    if (e && e.imm) {
      ctx.eperm();
      return 'Operation not permitted';
    }
    const parent = state.fs[dirName(abs)];
    if (!parent || parent.t !== 'd') return 'No such file or directory';
    if (e) e.c = append ? (e.c || '') + data : data;
    else
      state.fs[abs] = {
        t: 'f',
        c: data,
        m: '0644',
        o: state.user,
        g: state.user,
        mt: 'Mar 14 10:03',
      };
    if (e && e.s !== undefined && !append) delete e.s;
    return null;
  };
  ctx.parse = (valueFlags = []) => parseArgs(args, valueFlags);
  ctx.curl = () => parseCurl(args);
  ctx.http = (c, resp) => renderHttp(c, resp, ctx);
  return ctx;
}

function parseArgs(args, valueFlags) {
  const flags = new Set();
  const vals = {};
  const pos = [];
  for (let i = 0; i < args.length; i += 1) {
    const a = args[i];
    if (a === '--') {
      pos.push(...args.slice(i + 1));
      break;
    }
    if (a.startsWith('--')) {
      const [k, v] = a.slice(2).split(/=(.*)/s);
      flags.add(k);
      if (v !== undefined) vals[k] = v;
      else if (valueFlags.includes(k) && i + 1 < args.length) {
        vals[k] = args[i + 1];
        i += 1;
      }
    } else if (a.length > 1 && a[0] === '-' && /^-\d+$/.test(a)) {
      flags.add('num');
      vals.num = a.slice(1);
    } else if (a.length > 1 && a[0] === '-') {
      for (let j = 1; j < a.length; j += 1) {
        const ch = a[j];
        flags.add(ch);
        if (valueFlags.includes(ch)) {
          const rest = a.slice(j + 1);
          if (rest) vals[ch] = rest;
          else if (i + 1 < args.length) {
            vals[ch] = args[i + 1];
            i += 1;
          }
          break;
        }
      }
    } else pos.push(a);
  }
  return { flags, vals, pos };
}

function parseCurl(args) {
  const flags = new Set();
  const vals = {};
  let url = null;
  const withVal = [
    '-H',
    '-X',
    '-d',
    '-o',
    '-m',
    '-u',
    '-w',
    '-A',
    '-e',
    '--max-time',
    '--connect-timeout',
    '--retry',
    '--header',
    '--data',
    '--request',
    '--output',
    '--write-out',
  ];
  for (let i = 0; i < args.length; i += 1) {
    const a = args[i];
    if (a.startsWith('--')) {
      flags.add(a);
      if (withVal.includes(a)) {
        vals[a] = args[i + 1];
        i += 1;
      }
    } else if (a.startsWith('-') && a.length > 1) {
      if (withVal.includes(a)) {
        flags.add(a);
        vals[a] = args[i + 1];
        i += 1;
      } else
        a.slice(1)
          .split('')
          .forEach((ch) => flags.add('-' + ch));
    } else url = a;
  }
  if (!url) return { error: "curl: try 'curl --help' for more information", flags, vals };
  let u;
  try {
    u = new URL(/^[a-z]+:\/\//i.test(url) ? url : 'http://' + url);
  } catch {
    return { error: 'curl: (3) URL rejected: Malformed input to a URL function', flags, vals };
  }
  const port = u.port ? Number(u.port) : u.protocol === 'https:' ? 443 : 80;
  return { host: u.hostname, port, path: u.pathname + u.search, flags, vals, url };
}

function renderHttp(c, resp, ctx) {
  const f = c.flags;
  const w = c.vals['-w'] || c.vals['--write-out'];
  const outFile = c.vals['-o'] || c.vals['--output'];
  const statusLine = 'HTTP/1.1 ' + resp.status + ' ' + resp.text;
  const headers = Object.entries(resp.headers || {}).map(([k, v]) => k + ': ' + v);
  let out = '';
  let err = '';
  let code = 0;
  if (f.has('-v')) {
    out +=
      [
        '*   Trying 127.0.0.1:' + c.port + '...',
        '* Connected to ' + c.host + ' (127.0.0.1) port ' + c.port,
        '> GET ' + c.path + ' HTTP/1.1',
        '> Host: ' + c.host + ':' + c.port,
        '> User-Agent: curl/8.5.0',
        '> Accept: */*',
        '>',
      ].join('\n') + '\n';
    out += '< ' + statusLine + '\n' + headers.map((h) => '< ' + h).join('\n') + '\n<\n';
  } else if (f.has('-I') || f.has('-i')) {
    out += statusLine + '\n' + headers.join('\n') + '\n' + (f.has('-i') ? '\n' : '');
  }
  const failHttp = (f.has('-f') || f.has('--fail')) && resp.status >= 400;
  if (!f.has('-I') && !failHttp) {
    if (outFile && outFile !== '-') {
      if (outFile !== '/dev/null') ctx.write(outFile, resp.body + '\n', false);
    } else out += resp.body + '\n';
  }
  if (failHttp) {
    code = 22;
    if (!f.has('-s') || f.has('-S'))
      err = 'curl: (22) The requested URL returned error: ' + resp.status;
  }
  if (w) out += w.replace(/%\{http_code\}/g, String(resp.status)).replace(/\\n/g, '\n');
  return { out: out.replace(/\n$/, ''), err, code };
}

/* ------------------------------------------------------------------ */
/* generic commands                                                    */
/* ------------------------------------------------------------------ */

function readInput(ctx, files, cmdName) {
  // returns {texts:[{name,text}], errs:[]}
  const texts = [];
  const errs = [];
  if (!files.length) {
    texts.push({ name: '(stdin)', text: ctx.stdin || '' });
    return { texts, errs };
  }
  for (const f of files) {
    const r = ctx.read(f);
    if (r.error) errs.push(cmdName + ': ' + f + ': ' + r.error);
    else texts.push({ name: f, text: r.content });
  }
  return { texts, errs };
}

function fmtLs(ctx, abs, e, name, long, hum) {
  if (!long) return name;
  const size = hum ? human(sizeOf(e)) : String(sizeOf(e));
  return [
    permString(e),
    e.t === 'd' ? '2' : '1',
    e.o || 'root',
    e.g || e.o || 'root',
    size,
    e.mt || 'Mar 14 08:02',
    name,
  ];
}

function chmodApply(mode, spec, isDir) {
  const cur = parseInt(mode.slice(-3), 8);
  if (/^[0-7]{3,4}$/.test(spec)) return '0' + spec.slice(-3);
  let m = cur;
  for (const part of spec.split(',')) {
    const mt = part.match(/^([ugoa]*)([+\-=])([rwxX]*)$/);
    if (!mt) return null;
    const who = mt[1] || 'a';
    let bits = 0;
    if (mt[3].includes('r')) bits |= 4;
    if (mt[3].includes('w')) bits |= 2;
    if (mt[3].includes('x') || (mt[3].includes('X') && isDir)) bits |= 1;
    const targets = who.includes('a') ? ['u', 'g', 'o'] : who.split('');
    for (const t of targets) {
      const shift = t === 'u' ? 6 : t === 'g' ? 3 : 0;
      const mask = 7 << shift;
      if (mt[2] === '+') m |= bits << shift;
      else if (mt[2] === '-') m &= ~(bits << shift);
      else m = (m & ~mask) | (bits << shift);
    }
  }
  return '0' + (m & 0o777).toString(8).padStart(3, '0');
}

const GENERIC = {
  ':': (ctx) => ctx.ok(''),
  true: (ctx) => ctx.ok(''),
  false: (ctx) => ctx.fail('', 1),
  export: (ctx) => ctx.ok(''),
  exit: (ctx) => ctx.ok('logout\n(The incident is still open — the war-room session stays alive.)'),
  clear: (_ctx) => ({ out: '', err: '', code: 0, clear: true }),
  hint: (ctx) =>
    ctx.ok('Open the Runbook & Hints drawer to reveal progressive hints (small score cost).'),
  pwd: (ctx) => ctx.ok(ctx.state.cwd),
  whoami: (ctx) => ctx.ok(ctx.state.user),
  id: (ctx) =>
    ctx.ok(
      'uid=1000(' +
        ctx.state.user +
        ') gid=1000(' +
        ctx.state.user +
        ') groups=1000(' +
        ctx.state.user +
        '),27(sudo),999(docker)'
    ),
  hostname: (ctx) => ctx.ok(ctx.state.host),
  uname: (ctx) =>
    ctx.ok(
      ctx.args.includes('-a')
        ? 'Linux ' + ctx.state.host + ' 5.15.0-1057-aws #63-Ubuntu SMP x86_64 GNU/Linux'
        : 'Linux'
    ),
  date: (ctx) => ctx.ok(ctx.clock().toUTCString().replace('GMT', 'UTC').replace(',', '')),
  uptime: (ctx) => {
    const d = ctx.clock();
    const t = d.toISOString().slice(11, 19);
    return ctx.ok(' ' + t + ' up 41 days,  3:12,  2 users,  load average: 3.41, 2.87, 2.10');
  },
  history: (ctx) =>
    ctx.ok(ctx.state.cmdLog.map((c, i) => String(i + 1).padStart(4) + '  ' + c).join('\n')),
  which: (ctx) => {
    const name = ctx.args[0];
    if (!name) return ctx.fail('', 1);
    if (GENERIC_NAMES.includes(name) || KNOWN_REAL.includes(name))
      return ctx.ok('/usr/bin/' + name);
    return ctx.fail('', 1);
  },
  man: (ctx) => manLike(ctx),
  tldr: (ctx) => manLike(ctx),
  help: (ctx) => {
    const sc = ctx.sc;
    return ctx.ok(
      [
        'CommandAtlas War-Room shell — simulated host, real commands.',
        '',
        'Built-ins : ls cd pwd cat head tail grep wc sort uniq tee echo touch mkdir rm cp mv',
        '            chmod stat sed find ps free df history clear date uptime whoami hostname',
        'This host : ' + sc.supports.join(' '),
        '',
        'Pipes (|), &&, ;, > and >> redirects work. Tab completes paths. ↑/↓ browse history.',
        'On a phone? Open Quick Tokens to tap commands instead of typing.',
        'Stuck? Open the Runbook & Hints drawer. man <cmd> links to the CommandAtlas page.',
      ].join('\n')
    );
  },
  cd: (ctx) => {
    const target = ctx.args[0] || '~';
    const abs = ctx.abs(target === '-' ? ctx.state.home : target);
    const e = ctx.state.fs[abs];
    if (!e) return ctx.fail('bash: cd: ' + target + ': No such file or directory');
    if (e.t !== 'd') return ctx.fail('bash: cd: ' + target + ': Not a directory');
    ctx.state.cwd = abs;
    return ctx.ok('');
  },
  ls: (ctx) => {
    const { flags, pos } = ctx.parse();
    const long = flags.has('l');
    const all = flags.has('a') || flags.has('A');
    const hum = flags.has('h');
    const targets = pos.length ? pos : ['.'];
    const out = [];
    const errs = [];
    targets.forEach((t, idx) => {
      const abs = ctx.abs(t);
      const e = ctx.state.fs[abs];
      if (!e) {
        errs.push("ls: cannot access '" + t + "': No such file or directory");
        return;
      }
      if (ctx.sc.onList) ctx.sc.onList(ctx, abs);
      if (e.t !== 'd' || flags.has('d')) {
        const one = fmtLs(ctx, abs, e, t, long, hum);
        out.push(long ? ctx.table([one], 1) : one);
        return;
      }
      if (targets.length > 1) out.push((idx ? '\n' : '') + t + ':');
      const names = ctx.children(abs).filter((n) => all || !n.startsWith('.'));
      const rows = [];
      if (long && flags.has('a')) {
        rows.push(fmtLs(ctx, abs, e, '.', true, hum));
        rows.push(fmtLs(ctx, abs, ctx.state.fs[dirName(abs)], '..', true, hum));
      } else if (flags.has('a')) {
        rows.push('.', '..');
      }
      names.forEach((n) => {
        const child = ctx.state.fs[(abs === '/' ? '' : abs) + '/' + n];
        rows.push(fmtLs(ctx, abs, child, n, long, hum));
      });
      out.push(long ? 'total ' + names.length * 4 + '\n' + ctx.table(rows, 1) : rows.join('  '));
    });
    return { out: out.join('\n'), err: errs.join('\n'), code: errs.length ? 2 : 0 };
  },
  cat: (ctx) => {
    const files = ctx.args.filter((a) => !a.startsWith('-') || a === '-');
    const { texts, errs } = readInput(
      ctx,
      files.filter((f) => f !== '-'),
      'cat'
    );
    return {
      out: texts.map((t) => t.text.replace(/\n$/, '')).join('\n'),
      err: errs.join('\n'),
      code: errs.length ? 1 : 0,
    };
  },
  echo: (ctx) => {
    const a = [...ctx.args];
    while (a[0] === '-n' || a[0] === '-e' || a[0] === '-ne') a.shift();
    return ctx.ok(a.join(' '));
  },
  head: (ctx) => headTail(ctx, true),
  tail: (ctx) => headTail(ctx, false),
  grep: (ctx) => {
    const { flags, pos } = ctx.parse(['e']);
    const pat = pos.shift();
    if (pat === undefined) return ctx.fail('Usage: grep [OPTION]... PATTERNS [FILE]...', 2);
    let re;
    try {
      const src = flags.has('F') ? pat.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') : pat;
      re = new RegExp(src, flags.has('i') ? 'i' : '');
    } catch {
      return ctx.fail('grep: Invalid regular expression', 2);
    }
    const files = pos;
    const { texts, errs } = readInput(ctx, files, 'grep');
    const res = [];
    let count = 0;
    for (const t of texts) {
      t.text.split('\n').forEach((line, i) => {
        if (i === t.text.split('\n').length - 1 && line === '') return;
        const hit = re.test(line);
        if (hit !== flags.has('v')) {
          count += 1;
          const prefix =
            (texts.length > 1 || flags.has('r') ? t.name + ':' : '') +
            (flags.has('n') ? i + 1 + ':' : '');
          res.push(prefix + line);
        }
      });
    }
    if (flags.has('c')) return { out: String(count), err: errs.join('\n'), code: count ? 0 : 1 };
    return { out: res.join('\n'), err: errs.join('\n'), code: res.length ? 0 : 1 };
  },
  wc: (ctx) => {
    const { flags, pos } = ctx.parse();
    const { texts, errs } = readInput(ctx, pos, 'wc');
    const rows = texts.map((t) => {
      const lines = t.text === '' ? 0 : t.text.replace(/\n$/, '').split('\n').length;
      const words = t.text.split(/\s+/).filter(Boolean).length;
      const bytes = t.text.length;
      let cols;
      if (flags.has('l')) cols = [lines];
      else if (flags.has('w')) cols = [words];
      else if (flags.has('c')) cols = [bytes];
      else cols = [lines, words, bytes];
      return cols.join(' ') + (pos.length ? ' ' + t.name : '');
    });
    return { out: rows.join('\n'), err: errs.join('\n'), code: 0 };
  },
  sort: (ctx) => {
    const { flags, pos } = ctx.parse();
    const { texts } = readInput(ctx, pos, 'sort');
    let lines = texts.flatMap((t) => t.text.replace(/\n$/, '').split('\n')).filter((l) => l !== '');
    const val = (l) => {
      const tok = l.trim().split(/\s+/)[0] || '';
      const m = tok.match(/^([\d.]+)([KMGT]?)/);
      if (!m) return 0;
      const mult = { '': 1, K: 1024, M: 1024 ** 2, G: 1024 ** 3, T: 1024 ** 4 }[m[2]];
      return flags.has('h') ? parseFloat(m[1]) * mult : parseFloat(m[1]);
    };
    if (flags.has('h') || flags.has('n')) lines.sort((a, b) => val(a) - val(b));
    else lines.sort();
    if (flags.has('u')) lines = lines.filter((l, i) => lines.indexOf(l) === i);
    if (flags.has('r')) lines.reverse();
    return ctx.ok(lines.join('\n'));
  },
  uniq: (ctx) => {
    const { flags, pos } = ctx.parse();
    const { texts } = readInput(ctx, pos, 'uniq');
    const lines = texts.flatMap((t) => t.text.replace(/\n$/, '').split('\n'));
    const out = [];
    for (const l of lines) {
      const last = out[out.length - 1];
      if (last && last.l === l) last.n += 1;
      else out.push({ l, n: 1 });
    }
    return ctx.ok(
      out.map((o) => (flags.has('c') ? String(o.n).padStart(7) + ' ' : '') + o.l).join('\n')
    );
  },
  tee: (ctx) => {
    const { flags, pos } = ctx.parse();
    const data = ctx.stdin || '';
    const errs = [];
    for (const f of pos) {
      const msg = ctx.write(f, data, flags.has('a'));
      if (msg) errs.push('tee: ' + f + ': ' + msg);
    }
    return { out: data.replace(/\n$/, ''), err: errs.join('\n'), code: errs.length ? 1 : 0 };
  },
  touch: (ctx) => {
    const errs = [];
    for (const f of ctx.args.filter((a) => !a.startsWith('-'))) {
      const abs = ctx.abs(f);
      if (ctx.state.fs[abs]) continue;
      const msg = ctx.write(f, '', false);
      if (msg) errs.push("touch: cannot touch '" + f + "': " + msg);
    }
    return { out: '', err: errs.join('\n'), code: errs.length ? 1 : 0 };
  },
  mkdir: (ctx) => {
    const { flags, pos } = ctx.parse();
    const errs = [];
    for (const d of pos) {
      const abs = ctx.abs(d);
      if (ctx.state.fs[abs]) {
        if (!flags.has('p')) errs.push("mkdir: cannot create directory '" + d + "': File exists");
        continue;
      }
      const parent = ctx.state.fs[dirName(abs)];
      if (!parent && !flags.has('p')) {
        errs.push("mkdir: cannot create directory '" + d + "': No such file or directory");
        continue;
      }
      if (ctx.sc.onWrite) {
        const hook = ctx.sc.onWrite(ctx, abs + '/.dir', '', false);
        if (typeof hook === 'string') {
          errs.push("mkdir: cannot create directory '" + d + "': " + hook);
          continue;
        }
      }
      ctx.state.fs[abs] = {
        t: 'd',
        m: '0755',
        o: ctx.state.user,
        g: ctx.state.user,
        mt: 'Mar 14 10:03',
      };
    }
    return { out: '', err: errs.join('\n'), code: errs.length ? 1 : 0 };
  },
  rm: (ctx) => {
    const { flags, pos } = ctx.parse();
    const rec = flags.has('r') || flags.has('R');
    const errs = [];
    for (const f of pos) {
      const abs = ctx.abs(f);
      const e = ctx.state.fs[abs];
      if (!e) {
        if (!flags.has('f')) errs.push("rm: cannot remove '" + f + "': No such file or directory");
        continue;
      }
      if (e.t === 'd' && !rec) {
        errs.push("rm: cannot remove '" + f + "': Is a directory");
        continue;
      }
      const victims = Object.keys(ctx.state.fs).filter((k) => k === abs || k.startsWith(abs + '/'));
      const locked = victims.find((k) => ctx.state.fs[k].imm);
      if (locked) {
        ctx.eperm();
        errs.push(
          "rm: cannot remove '" + (locked === abs ? f : locked) + "': Operation not permitted"
        );
        continue;
      }
      if (ctx.sc.onRemove) {
        const hook = ctx.sc.onRemove(ctx, abs);
        if (typeof hook === 'string') {
          errs.push("rm: cannot remove '" + f + "': " + hook);
          continue;
        }
      }
      victims.forEach((k) => delete ctx.state.fs[k]);
    }
    return { out: '', err: errs.join('\n'), code: errs.length ? 1 : 0 };
  },
  cp: (ctx) => {
    const { flags, pos } = ctx.parse();
    if (pos.length < 2)
      return ctx.fail("cp: missing destination file operand after '" + (pos[0] || '') + "'");
    const dst = pos.pop();
    const dstAbs = ctx.abs(dst);
    const errs = [];
    for (const src of pos) {
      const se = ctx.entry(src);
      if (!se) {
        errs.push("cp: cannot stat '" + src + "': No such file or directory");
        continue;
      }
      if (se.t === 'd' && !flags.has('r') && !flags.has('R') && !flags.has('a')) {
        errs.push("cp: -r not specified; omitting directory '" + src + "'");
        continue;
      }
      let target = dstAbs;
      if (ctx.state.fs[dstAbs] && ctx.state.fs[dstAbs].t === 'd')
        target = dstAbs + '/' + baseName(ctx.abs(src));
      const msg = ctx.write(target, se.c || '', false);
      if (msg) errs.push("cp: cannot create regular file '" + dst + "': " + msg);
      else if (ctx.state.fs[target]) {
        ctx.state.fs[target].m = se.m;
      }
    }
    return { out: '', err: errs.join('\n'), code: errs.length ? 1 : 0 };
  },
  mv: (ctx) => {
    const { pos } = ctx.parse();
    if (pos.length < 2) return ctx.fail('mv: missing file operand');
    const dst = pos.pop();
    const errs = [];
    for (const src of pos) {
      const abs = ctx.abs(src);
      const se = ctx.state.fs[abs];
      if (!se) {
        errs.push("mv: cannot stat '" + src + "': No such file or directory");
        continue;
      }
      let target = ctx.abs(dst);
      if (ctx.state.fs[target] && ctx.state.fs[target].t === 'd')
        target = target + '/' + baseName(abs);
      if (se.imm || (ctx.state.fs[target] && ctx.state.fs[target].imm)) {
        ctx.eperm();
        errs.push("mv: cannot move '" + src + "' to '" + dst + "': Operation not permitted");
        continue;
      }
      ctx.state.fs[target] = se;
      delete ctx.state.fs[abs];
    }
    return { out: '', err: errs.join('\n'), code: errs.length ? 1 : 0 };
  },
  chmod: (ctx) => {
    const { flags, pos } = ctx.parse();
    const spec = pos.shift();
    if (!spec || !pos.length)
      return ctx.fail("chmod: missing operand after '" + (spec || 'chmod') + "'");
    const errs = [];
    for (const f of pos) {
      const abs = ctx.abs(f);
      const e = ctx.state.fs[abs];
      if (!e) {
        errs.push("chmod: cannot access '" + f + "': No such file or directory");
        continue;
      }
      const targets =
        flags.has('R') && e.t === 'd'
          ? Object.keys(ctx.state.fs).filter((k) => k === abs || k.startsWith(abs + '/'))
          : [abs];
      for (const k of targets) {
        const te = ctx.state.fs[k];
        if (te.imm) {
          ctx.eperm();
          errs.push(
            "chmod: changing permissions of '" + (k === abs ? f : k) + "': Operation not permitted"
          );
          continue;
        }
        const nm = chmodApply(te.m || '0644', spec, te.t === 'd');
        if (!nm) {
          errs.push("chmod: invalid mode: '" + spec + "'");
          break;
        }
        te.m = nm;
      }
    }
    return { out: '', err: errs.join('\n'), code: errs.length ? 1 : 0 };
  },
  stat: (ctx) => {
    const { vals, pos } = ctx.parse(['c', 'format']);
    const fmt = vals.c || vals.format;
    const out = [];
    const errs = [];
    for (const f of pos) {
      const e = ctx.entry(f);
      if (!e) {
        errs.push("stat: cannot statx '" + f + "': No such file or directory");
        continue;
      }
      if (ctx.sc.onList) ctx.sc.onList(ctx, ctx.abs(f));
      const mode = (e.m || '0644').slice(-3);
      if (fmt) {
        out.push(
          fmt
            .replace(/%a/g, mode)
            .replace(/%A/g, permString(e))
            .replace(/%n/g, f)
            .replace(/%U/g, e.o || 'root')
            .replace(/%G/g, e.g || 'root')
            .replace(/%s/g, String(sizeOf(e)))
            .replace(/%F/g, e.t === 'd' ? 'directory' : 'regular file')
        );
      } else {
        out.push(
          [
            '  File: ' + f,
            '  Size: ' +
              sizeOf(e) +
              '\tBlocks: 8          IO Block: 4096   ' +
              (e.t === 'd' ? 'directory' : 'regular file'),
            'Access: (' +
              (e.m || '0644') +
              '/' +
              permString(e) +
              ')  Uid: ( 1000/ ' +
              (e.o || 'root') +
              ')   Gid: ( 1000/ ' +
              (e.g || 'root') +
              ')',
            'Modify: 2025-03-14 08:02:11.000000000 +0000',
          ].join('\n')
        );
      }
    }
    return { out: out.join('\n'), err: errs.join('\n'), code: errs.length ? 1 : 0 };
  },
  sed: (ctx) => {
    const { flags, pos } = ctx.parse(['e']);
    const expr = pos.shift();
    const m = expr && expr.match(/^s(.)(.*?)\1(.*?)\1([gi]*)$/);
    if (!m)
      return ctx.fail(
        'sed: -e expression #1, char 0: only simple s/old/new/[g] expressions are simulated'
      );
    let re;
    try {
      re = new RegExp(m[2], m[4].replace('i', 'i') + (m[4].includes('g') ? 'g' : ''));
    } catch {
      return ctx.fail('sed: invalid regex');
    }
    const inplace = flags.has('i');
    if (!pos.length && !inplace) {
      return ctx.ok(
        (ctx.stdin || '')
          .replace(/\n$/, '')
          .split('\n')
          .map((l) => l.replace(re, m[3]))
          .join('\n')
      );
    }
    const errs = [];
    const outs = [];
    for (const f of pos) {
      const r = ctx.read(f);
      if (r.error) {
        errs.push("sed: can't read " + f + ': ' + r.error);
        continue;
      }
      const next = r.content
        .split('\n')
        .map((l) => l.replace(re, m[3]))
        .join('\n');
      if (inplace) {
        const e = ctx.entry(f);
        if (e.imm) {
          ctx.eperm();
          errs.push(
            'sed: cannot rename ' + dirName(ctx.abs(f)) + '/sedX7aB2c: Operation not permitted'
          );
          continue;
        }
        const msg = ctx.write(f, next, false);
        if (msg) errs.push('sed: ' + f + ': ' + msg);
      } else outs.push(next.replace(/\n$/, ''));
    }
    return { out: outs.join('\n'), err: errs.join('\n'), code: errs.length ? 4 : 0 };
  },
  find: (ctx) => {
    const { vals, pos } = ctx.parse(['name', 'type', 'size', 'mtime', 'maxdepth']);
    // find uses single-dash long options; reparse manually
    const a = ctx.args;
    let start = '.';
    if (a[0] && !a[0].startsWith('-')) start = a[0];
    let name = null;
    let type = null;
    let minBytes = null;
    for (let i = 0; i < a.length; i += 1) {
      if (a[i] === '-name' || a[i] === '-iname') name = a[i + 1];
      if (a[i] === '-type') type = a[i + 1];
      if (a[i] === '-size') {
        const m = (a[i + 1] || '').match(/^\+?(\d+)([kMG]?)$/);
        if (m) minBytes = Number(m[1]) * { '': 512, k: 1024, M: 1024 ** 2, G: 1024 ** 3 }[m[2]];
      }
    }
    void vals;
    void pos;
    const base = ctx.abs(start);
    if (!ctx.state.fs[base]) return ctx.fail("find: '" + start + "': No such file or directory");
    const re = name
      ? new RegExp(
          '^' +
            name
              .replace(/[.+^${}()|[\]\\]/g, '\\$&')
              .replace(/\*/g, '.*')
              .replace(/\?/g, '.') +
            '$'
        )
      : null;
    const rows = Object.keys(ctx.state.fs)
      .filter((k) => k === base || k.startsWith(base === '/' ? '/' : base + '/'))
      .sort()
      .filter((k) => {
        const e = ctx.state.fs[k];
        if (type === 'f' && e.t !== 'f') return false;
        if (type === 'd' && e.t !== 'd') return false;
        if (re && !re.test(baseName(k))) return false;
        if (minBytes !== null && sizeOf(e) < minBytes) return false;
        return true;
      })
      .map((k) =>
        start.startsWith('/')
          ? k
          : k === base
            ? start
            : start.replace(/\/$/, '') + k.slice(base.length)
      );
    if (minBytes !== null && ctx.sc.onFind) ctx.sc.onFind(ctx, base, rows);
    return ctx.ok(rows.join('\n'));
  },
  lsattr: (ctx) => {
    const { flags, pos } = ctx.parse();
    const targets = pos.length ? pos : ['.'];
    const out = [];
    const errs = [];
    for (const t of targets) {
      const abs = ctx.abs(t);
      const e = ctx.state.fs[abs];
      if (!e) {
        errs.push('lsattr: No such file or directory while trying to stat ' + t);
        continue;
      }
      if (ctx.sc.onList) ctx.sc.onList(ctx, abs);
      const row = (ent, name) =>
        (ent.imm ? '----i---------e-------' : '--------------e-------') + ' ' + name;
      if (e.t === 'd' && !flags.has('d')) {
        ctx
          .children(abs)
          .forEach((n) =>
            out.push(
              row(
                ctx.state.fs[(abs === '/' ? '' : abs) + '/' + n],
                (t === '.' ? './' : t.replace(/\/$/, '') + '/') + n
              )
            )
          );
      } else out.push(row(e, t));
    }
    return { out: out.join('\n'), err: errs.join('\n'), code: errs.length ? 1 : 0 };
  },
  chattr: (ctx) => {
    const { pos } = ctx.parse();
    const spec = ctx.args.find((a) => /^[+\-=][aAcCdDeijsStTu]+$/.test(a));
    const files = ctx.args.filter((a) => a !== spec && !a.startsWith('-R'));
    if (!spec)
      return ctx.fail('Usage: chattr [-pRVf] [-+=aAcCdDeijAdtsSu] [-v version] files...', 1);
    void pos;
    const errs = [];
    for (const f of files) {
      const e = ctx.entry(f);
      if (!e) {
        errs.push('chattr: No such file or directory while trying to stat ' + f);
        continue;
      }
      if (spec.includes('i') && !ctx.sudo && ctx.state.user !== 'root') {
        errs.push(
          'chattr: Operation not permitted while setting flags on ' +
            f +
            ' (changing attributes needs root — retry with sudo)'
        );
        continue;
      }
      if (spec[0] === '+' && spec.includes('i')) e.imm = true;
      if (spec[0] === '-' && spec.includes('i')) delete e.imm;
    }
    return { out: '', err: errs.join('\n'), code: errs.length ? 1 : 0 };
  },
  free: (ctx) => {
    const m = ctx.sc.metrics(ctx.state);
    const total = 16384;
    const used = Math.round((m.ram / 100) * total);
    const f = (mb) => (ctx.args.includes('-h') ? (mb / 1024).toFixed(1) + 'Gi' : String(mb));
    return ctx.ok(
      table([
        ['', 'total', 'used', 'free', 'shared', 'buff/cache', 'available'],
        ['Mem:', f(total), f(used), f(total - used - 1200), f(210), f(1200), f(total - used)],
        ['Swap:', f(0), f(0), f(0)],
      ])
    );
  },
  ps: (ctx) => {
    const procs = ctx.state.procs;
    const { flags } = ctx.parse();
    const ef = ctx.args.includes('-ef') || ctx.args.includes('-e') || ctx.args.includes('-A');
    if (ef) {
      return ctx.ok(
        table([
          ['UID', 'PID', 'PPID', 'C', 'STIME', 'TTY', 'TIME', 'CMD'],
          ...procs.map((p) => [
            p.user,
            p.pid,
            p.ppid || 1,
            0,
            p.start || 'Mar10',
            p.tty || '?',
            p.time || '00:00:00',
            p.cmd,
          ]),
        ])
      );
    }
    if (flags.has('a') || flags.has('u') || flags.has('x') || ctx.args.includes('aux')) {
      return ctx.ok(
        table([
          ['USER', 'PID', '%CPU', '%MEM', 'VSZ', 'RSS', 'TTY', 'STAT', 'START', 'TIME', 'COMMAND'],
          ...procs.map((p) => [
            p.user,
            p.pid,
            (p.cpu || 0).toFixed(1),
            (p.mem || 0).toFixed(1),
            p.vsz || 12000,
            p.rss || 4800,
            p.tty || '?',
            p.stat || 'Ss',
            p.start || 'Mar10',
            p.time || '0:00',
            p.cmd,
          ]),
        ])
      );
    }
    const mine = procs.filter((p) => p.tty && p.tty !== '?');
    return ctx.ok(
      table([
        ['PID', 'TTY', 'TIME', 'CMD'],
        ...mine.map((p) => [p.pid, p.tty, '00:00:00', p.cmd.split(' ')[0].replace(/^.*\//, '')]),
      ])
    );
  },
  df: (ctx) => {
    const hum = ctx.args.some((a) => /h/.test(a) && a.startsWith('-'));
    void hum;
    return ctx.ok(
      table([
        ['Filesystem', 'Size', 'Used', 'Avail', 'Use%', 'Mounted on'],
        ['/dev/nvme0n1p1', '50G', '19G', '31G', '38%', '/'],
        ['tmpfs', '7.8G', '0', '7.8G', '0%', '/dev/shm'],
      ])
    );
  },
};

function manLike(ctx) {
  const name = ctx.args.find((a) => !a.startsWith('-'));
  if (!name) return ctx.fail('What manual page do you want?', 1);
  return ctx.ok(
    [
      'No local manual in the war-room sandbox.',
      'CommandAtlas reference → /command/' + name + '   (open it from the Runbook drawer)',
    ].join('\n')
  );
}

function headTail(ctx, isHead) {
  const { vals, pos } = ctx.parse(['n', 'c']);
  const n = Number(vals.n || vals.num || 10);
  const { texts, errs } = readInput(ctx, pos, isHead ? 'head' : 'tail');
  const outs = texts.map((t) => {
    const ls = t.text.replace(/\n$/, '').split('\n');
    const sel = isHead ? ls.slice(0, n) : ls.slice(-n);
    return (texts.length > 1 ? '==> ' + t.name + ' <==\n' : '') + sel.join('\n');
  });
  return { out: outs.join('\n\n'), err: errs.join('\n'), code: errs.length ? 1 : 0 };
}

/* ------------------------------------------------------------------ */
/* tab completion                                                      */
/* ------------------------------------------------------------------ */

export function complete(state, input) {
  const sc = getScenario(state.id);
  const m = input.match(/^([\s\S]*?)(\S*)$/);
  const head = m[1];
  const word = m[2];
  const isFirst = head.trim() === '' || /(\||&&|;)\s*$/.test(head);
  let cands = [];
  if (isFirst) {
    cands = Array.from(new Set([...GENERIC_NAMES, ...sc.supports])).filter((c) =>
      c.startsWith(word)
    );
  } else {
    const idx = word.lastIndexOf('/');
    const dirPart = idx >= 0 ? word.slice(0, idx + 1) : '';
    const partial = word.slice(idx + 1);
    const dirAbs = absPath(state, dirPart || '.');
    if (state.fs[dirAbs] && state.fs[dirAbs].t === 'd') {
      cands = childNames(state.fs, dirAbs)
        .filter((n) => n.startsWith(partial))
        .map(
          (n) =>
            dirPart + n + (state.fs[(dirAbs === '/' ? '' : dirAbs) + '/' + n].t === 'd' ? '/' : '')
        );
    }
  }
  if (!cands.length) return { value: input, options: [] };
  let prefix = cands[0];
  for (const c of cands) {
    while (!c.startsWith(prefix)) prefix = prefix.slice(0, -1);
  }
  const single = cands.length === 1;
  return {
    value: head + prefix + (single && !prefix.endsWith('/') ? ' ' : ''),
    options: single ? [] : cands,
  };
}
