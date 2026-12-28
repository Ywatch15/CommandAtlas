/* eslint-disable react-hooks/rules-of-hooks */
// CommandAtlas · Explain Command 2.0 — pure JS shell deconstruction engine.
// Tokenizer -> AST/stages -> delegation & flag analysis -> blast-radius scorer -> safer-rewrite engine.
// No DOM, no network: safe to import on the server (SSR) and in tests.
import { KB, SIGNALS, SIGNAL_BY_NAME, PREFIX_KEYWORDS } from './commandKnowledge.js';

/* ═════════════════════════════ 1 · TOKENIZER ═════════════════════════════ */

const ASSIGN_RE = /^([A-Za-z_][A-Za-z0-9_]*)(\+?=)([\s\S]*)$/;
const OPS = [
  '<<<',
  '<<-',
  '&>>',
  '>>',
  '<<',
  '&>',
  '>&',
  '>|',
  '<&',
  '<>',
  '|&',
  '||',
  '&&',
  ';;',
  '<',
  '>',
  '|',
  '&',
  ';',
  '(',
  ')',
];
const VAR_SCAN = /\$(?:\{([^}]*)\}|([A-Za-z_][A-Za-z0-9_]*)|([0-9@#?*!]))/g;
const VAR_HEAD = /^\$(?:\{([^}]*)\}|([A-Za-z_][A-Za-z0-9_]*)|([0-9@#?*!]))/;

export const isRedirectOp = (v) => /[<>]/.test(v);

function matchParen(src, open) {
  const n = src.length;
  let depth = 0;
  for (let j = open; j < n; j++) {
    const c = src[j];
    if (c === '\\') {
      j++;
      continue;
    }
    if (c === "'") {
      const k = src.indexOf("'", j + 1);
      if (k === -1) return n;
      j = k;
      continue;
    }
    if (c === '"') {
      j++;
      while (j < n && src[j] !== '"') {
        if (src[j] === '\\') j++;
        j++;
      }
      continue;
    }
    if (c === '(') depth++;
    else if (c === ')') {
      depth--;
      if (depth === 0) return j;
    }
  }
  return n;
}

function findBacktick(src, from) {
  for (let j = from; j < src.length; j++) {
    if (src[j] === '\\') {
      j++;
      continue;
    }
    if (src[j] === '`') return j;
  }
  return src.length;
}

function unescapeDouble(text) {
  return text.replace(/\\([\\"$`\n])/g, (_, c) => (c === '\n' ? '' : c));
}

function readWord(src, s, base, prefix, errors) {
  const n = src.length;
  let i = s;
  const segs = [];
  const subs = [];
  const pushPlain = (ch, at) => {
    const last = segs[segs.length - 1];
    if (last && last.t === 'plain') {
      last.text += ch;
      last.end = base + at + ch.length;
    } else segs.push({ t: 'plain', text: ch, start: base + at, end: base + at + ch.length });
  };
  const makeSub = (kind, open, close, quoted) => {
    const bodyStart = kind === '`' ? open + 1 : open + 2;
    const end = Math.min(close + 1, n);
    const body = src.slice(bodyStart, Math.min(close, n));
    const arithmetic = kind === '$(' && body.startsWith('(') && body.endsWith(')');
    const sub = {
      kind,
      start: base + open,
      end: base + end,
      bodyStart: base + bodyStart,
      body,
      arithmetic,
      quoted,
      raw: src.slice(open, end),
    };
    subs.push(sub);
    return sub;
  };

  while (i < n) {
    const c = src[i];
    if (c === ' ' || c === '\t' || c === '\n' || c === '\r') break;
    if ('|&;()<>'.includes(c)) {
      if ((c === '<' || c === '>') && src[i + 1] === '(' && i === s) {
        const close = matchParen(src, i + 1);
        const sub = makeSub(c + '(', i, close, false);
        segs.push({ t: 'sub', sub, start: sub.start, end: sub.end, text: sub.raw });
        i = Math.min(close + 1, n);
        continue;
      }
      break;
    }
    if (c === "'") {
      const j = src.indexOf("'", i + 1);
      if (j === -1) errors.push({ msg: 'Unterminated single quote', at: base + i });
      const endIdx = j === -1 ? n : j;
      segs.push({
        t: 'single',
        text: src.slice(i + 1, endIdx),
        start: base + i,
        end: base + (j === -1 ? n : j + 1),
      });
      i = j === -1 ? n : j + 1;
      continue;
    }
    if (c === '$' && src[i + 1] === "'") {
      let j = i + 2;
      while (j < n && src[j] !== "'") {
        if (src[j] === '\\') j++;
        j++;
      }
      segs.push({
        t: 'single',
        ansi: true,
        text: src.slice(i + 2, Math.min(j, n)),
        start: base + i,
        end: base + Math.min(j + 1, n),
      });
      i = Math.min(j + 1, n);
      continue;
    }
    if (c === '"') {
      let j = i + 1;
      let closed = false;
      const innerSubs = [];
      while (j < n) {
        const d = src[j];
        if (d === '\\') {
          j += 2;
          continue;
        }
        if (d === '"') {
          closed = true;
          break;
        }
        if (d === '$' && src[j + 1] === '(') {
          const k = matchParen(src, j + 1);
          innerSubs.push(makeSub('$(', j, k, true));
          j = k + 1;
          continue;
        }
        if (d === '`') {
          const k = findBacktick(src, j + 1);
          innerSubs.push(makeSub('`', j, k, true));
          j = k + 1;
          continue;
        }
        j++;
      }
      if (!closed) errors.push({ msg: 'Unterminated double quote', at: base + i });
      const endIdx = closed ? j : n;
      segs.push({
        t: 'double',
        text: src.slice(i + 1, endIdx),
        subs: innerSubs,
        start: base + i,
        end: base + (closed ? j + 1 : n),
      });
      i = closed ? j + 1 : n;
      continue;
    }
    if (c === '\\') {
      if (i + 1 >= n) {
        i++;
        continue;
      }
      if (src[i + 1] === '\n') {
        i += 2;
        continue;
      }
      segs.push({ t: 'esc', text: src[i + 1], start: base + i, end: base + i + 2 });
      i += 2;
      continue;
    }
    if (c === '$' && src[i + 1] === '(') {
      const close = matchParen(src, i + 1);
      const sub = makeSub('$(', i, close, false);
      segs.push({ t: 'sub', sub, start: sub.start, end: sub.end, text: sub.raw });
      i = Math.min(close + 1, n);
      continue;
    }
    if (c === '`') {
      const close = findBacktick(src, i + 1);
      const sub = makeSub('`', i, close, false);
      segs.push({ t: 'sub', sub, start: sub.start, end: sub.end, text: sub.raw });
      i = Math.min(close + 1, n);
      continue;
    }
    if (c === '$') {
      const m = VAR_HEAD.exec(src.slice(i, i + 80));
      if (m) {
        segs.push({
          t: 'var',
          text: m[0],
          name: m[1] || m[2] || m[3],
          start: base + i,
          end: base + i + m[0].length,
        });
        i += m[0].length;
        continue;
      }
    }
    pushPlain(c, i);
    i++;
  }

  const raw = src.slice(s, i);
  const value = segs.map((sg) => (sg.t === 'double' ? unescapeDouble(sg.text) : sg.text)).join('');
  const kinds = new Set(
    segs.filter((sg) => sg.t === 'single' || sg.t === 'double').map((sg) => sg.t)
  );
  const quote = kinds.size === 0 ? 'none' : kinds.size === 2 ? 'mixed' : [...kinds][0];
  const plainText = segs
    .filter((sg) => sg.t === 'plain')
    .map((sg) => sg.text)
    .join('');
  const vars = [];
  for (const sg of segs) {
    if (sg.t === 'var') vars.push({ name: sg.name, quoted: false });
    if (sg.t === 'double')
      for (const m of sg.text.matchAll(VAR_SCAN))
        vars.push({ name: m[1] || m[2] || m[3], quoted: true });
  }
  const glob =
    /\*|\[[^\]]+\]/.test(plainText) || (/\?/.test(plainText) && !/:\/\//.test(plainText));
  const brace = /\{[^{}\s]*(?:,|\.\.)[^{}\s]*\}/.test(plainText);
  const tilde = segs[0]?.t === 'plain' && segs[0].text.startsWith('~');
  return {
    tok: {
      type: 'word',
      raw,
      value,
      start: base + s,
      end: base + i,
      id: `${prefix}t${base + s}`,
      segs,
      subs,
      vars,
      quote,
      glob,
      brace,
      tilde,
      hasEsc: segs.some((sg) => sg.t === 'esc'),
    },
    next: i,
  };
}

export function lex(src, base = 0, prefix = '') {
  const tokens = [];
  const errors = [];
  const n = src.length;
  let i = 0;
  const pending = [];
  let awaiting = null;
  const mk = (type, s, e, extra = {}) => ({
    type,
    raw: src.slice(s, e),
    value: src.slice(s, e),
    start: base + s,
    end: base + e,
    id: `${prefix}t${base + s}`,
    ...extra,
  });

  while (i < n) {
    const c = src[i];
    if (c === ' ' || c === '\t' || c === '\r') {
      i++;
      continue;
    }
    if (c === '\\' && src[i + 1] === '\n') {
      i += 2;
      continue;
    }
    if (c === '\n') {
      tokens.push(mk('op', i, i + 1, { value: '\n' }));
      i++;
      for (const h of pending) {
        if (h.delimiter == null) continue;
        const bodyStart = i;
        let pos = i;
        let terminated = false;
        let bodyEnd = n;
        let delimEnd = n;
        while (pos <= n) {
          const lineEnd = src.indexOf('\n', pos);
          const stop = lineEnd === -1 ? n : lineEnd;
          const line = src.slice(pos, stop);
          const cmp = h.strip ? line.replace(/^\t+/, '') : line;
          if (cmp === h.delimiter) {
            terminated = true;
            bodyEnd = pos;
            delimEnd = stop;
            pos = stop;
            break;
          }
          if (lineEnd === -1) {
            pos = n;
            break;
          }
          pos = lineEnd + 1;
        }
        const body = src.slice(bodyStart, Math.max(bodyStart, bodyEnd));
        const bt = mk('heredoc', bodyStart, terminated ? delimEnd : n, { label: h.delimiter });
        tokens.push(bt);
        h.tok.heredoc = {
          delimiter: h.delimiter,
          quoted: h.quoted,
          strip: h.strip,
          body,
          terminated,
          tokId: bt.id,
        };
        if (!terminated)
          errors.push({ msg: `Heredoc "${h.delimiter}" is never closed`, at: base + bodyStart });
        i = terminated ? delimEnd : n;
      }
      pending.length = 0;
      continue;
    }
    if (c === '#') {
      let j = src.indexOf('\n', i);
      if (j === -1) j = n;
      tokens.push(mk('comment', i, j));
      i = j;
      continue;
    }
    if (!((c === '<' || c === '>') && src[i + 1] === '(')) {
      const fdm = /^\d{1,2}(?=[<>])/.exec(src.slice(i, i + 4));
      const fdPrefix = fdm ? fdm[0] : '';
      const opStart = i + fdPrefix.length;
      const op = OPS.find((o) => src.startsWith(o, opStart));
      if (op && (!fdPrefix || isRedirectOp(op))) {
        const tok = mk('op', i, opStart + op.length, { value: fdPrefix + op });
        tokens.push(tok);
        if (op === '<<' || op === '<<-') {
          const h = { tok, strip: op === '<<-', delimiter: null, quoted: false };
          pending.push(h);
          awaiting = h;
        }
        i = opStart + op.length;
        continue;
      }
    }
    const { tok, next } = readWord(src, i, base, prefix, errors);
    if (next === i) {
      i++;
      continue;
    }
    tokens.push(tok);
    if (awaiting) {
      awaiting.delimiter = tok.value;
      awaiting.quoted = tok.quote !== 'none' || tok.hasEsc;
      awaiting = null;
    }
    i = next;
  }
  return { tokens, errors };
}

/* ═════════════════════════════ 2 · WORD NOTES ═════════════════════════════ */

export function tokenNotes(tok) {
  const out = [];
  if (!tok) return out;
  const hasSingle = tok.segs.some((s) => s.t === 'single');
  const hasDouble = tok.segs.some((s) => s.t === 'double');
  if (hasSingle) {
    const dollar = tok.segs.some((s) => s.t === 'single' && /[$`]/.test(s.text));
    out.push({
      k: 'single',
      sev: 'info',
      label: "'single'",
      text: dollar
        ? 'Single quotes: fully literal. $ and backticks are NOT expanded by the shell (the program sees them as-is).'
        : 'Single-quoted: passed through literally, spaces and all.',
    });
  }
  if (hasDouble) {
    const expands = tok.segs.some(
      (s) => s.t === 'double' && (/\$[A-Za-z_{0-9@#?*!]/.test(s.text) || s.subs.length)
    );
    out.push(
      expands
        ? {
            k: 'double',
            sev: 'warn',
            label: '"double $"',
            text: 'Double quotes: $VAR and $(…) EXPAND before the command runs. Spaces are protected, but values are injected.',
          }
        : {
            k: 'double',
            sev: 'info',
            label: '"double"',
            text: 'Double-quoted: protects spaces and globs; $ and backticks would still expand.',
          }
    );
  }
  const bare = tok.vars.filter((v) => !v.quoted);
  if (bare.length)
    out.push({
      k: 'var',
      sev: 'warn',
      label: `$${bare[0].name}`,
      text: `Unquoted $${bare[0].name}: the shell word-splits AND globs the value. Empty or spaced values change the arguments — wrap it as "$${bare[0].name}".`,
    });
  if (tok.glob) {
    const dbl = tok.value.includes('**');
    out.push({
      k: 'glob',
      sev: 'info',
      label: dbl ? '**' : 'GLOB',
      text: dbl
        ? '`**` matches across directories only with bash globstar (shopt -s globstar) or zsh. Otherwise it behaves like a single `*`. The shell expands it before the command runs.'
        : 'Glob: the SHELL expands this to matching paths before the command runs. No match = the literal text (bash) or an error (zsh).',
    });
  }
  if (tok.brace)
    out.push({
      k: 'brace',
      sev: 'info',
      label: '{a,b}',
      text: 'Brace expansion: becomes several words before the command runs.',
    });
  if (tok.tilde)
    out.push({ k: 'tilde', sev: 'info', label: '~', text: '~ expands to your $HOME.' });
  for (const sub of tok.subs) {
    if (sub.arithmetic)
      out.push({
        k: 'sub',
        sev: 'info',
        label: '$(( ))',
        text: 'Arithmetic expansion: evaluated by the shell.',
      });
    else
      out.push({
        k: 'sub',
        sev: 'info',
        label: sub.kind === '`' ? '` `' : sub.kind === '$(' ? '$( )' : sub.kind,
        text: 'Command substitution: runs FIRST; its stdout replaces this token.',
      });
  }
  return out;
}

/* ═════════════════════════════ 3 · PARSER / AST ═════════════════════════════ */

function createCtx(src) {
  return {
    src,
    stages: [],
    tokenKind: new Map(),
    tokenStage: new Map(),
    tokenHint: new Map(),
    rewrites: [],
    errors: [],
    nested: 0,
  };
}

function makeStage(ctx, props) {
  const st = {
    id: `s${ctx.stages.length}`,
    num: '',
    kind: 'simple',
    depth: 0,
    parentId: null,
    via: null,
    connector: null,
    connectorTokId: null,
    prev: null,
    next: null,
    nextConnector: null,
    background: false,
    keywords: [],
    assignments: [],
    redirects: [],
    layers: [],
    children: [],
    range: [0, 0],
    reliable: true,
    io: null,
    risk: null,
    ...props,
  };
  ctx.stages.push(st);
  return st;
}

function parseSource(ctx, src, base, depth, parentId, via, reliable, prefix) {
  const { tokens, errors } = lex(src, base, prefix);
  ctx.errors.push(...errors);
  const P = {
    toks: tokens.filter((t) => t.type === 'word' || t.type === 'op'),
    pos: 0,
    ctx,
    reliable,
  };
  parseSequence(P, false, depth, parentId, via);
  return tokens;
}

function parseSequence(P, closeParen, depth, parentId, via) {
  const { ctx } = P;
  let prev = null;
  let pending = null;
  let pipe = [];
  while (P.pos < P.toks.length) {
    const t = P.toks[P.pos];
    if (t.type === 'op') {
      const v = t.value;
      if (v === ')') {
        if (closeParen) return;
        ctx.errors.push({ msg: 'Unmatched )', at: t.start });
        ctx.tokenStage.set(t.id, prev ? prev.id : null);
        ctx.tokenKind.set(t.id, 'paren');
        P.pos++;
        continue;
      }
      if (v === ';' || v === '\n' || v === ';;') {
        if (!pending) pending = { op: ';', tokId: t.id };
        else ctx.tokenStage.set(t.id, prev ? prev.id : null);
        P.pos++;
        continue;
      }
      if (v === '&&' || v === '||' || v === '|' || v === '|&') {
        pending = { op: v, tokId: t.id };
        P.pos++;
        continue;
      }
      if (v === '&') {
        for (const s of pipe) s.background = true;
        if (prev) {
          prev.background = true;
          ctx.tokenStage.set(t.id, prev.id);
        }
        pending = { op: '&', tokId: t.id, fixed: true };
        pipe = [];
        P.pos++;
        continue;
      }
    }
    const stage = parseUnit(P, depth, parentId, via);
    if (!stage) continue;
    if (pending) {
      stage.connector = pending.op;
      stage.connectorTokId = pending.tokId;
      if (!pending.fixed) ctx.tokenStage.set(pending.tokId, stage.id);
    } else if (prev) stage.connector = ';';
    if (prev) {
      stage.prev = prev.id;
      prev.next = stage.id;
      prev.nextConnector = stage.connector;
    }
    pipe = pending && (pending.op === '|' || pending.op === '|&') ? [...pipe, stage] : [stage];
    prev = stage;
    pending = null;
  }
  if (pending && !pending.fixed && prev) ctx.tokenStage.set(pending.tokId, prev.id);
  if (closeParen)
    ctx.errors.push({
      msg: 'Unclosed ( — subshell never closes',
      at: P.toks.length ? P.toks[P.toks.length - 1].end : 0,
    });
}

function parseUnit(P, depth, parentId, via) {
  const { ctx } = P;
  const t = P.toks[P.pos];
  if (t.type === 'op' && t.value === '(') {
    const stage = makeStage(ctx, { kind: 'subshell', depth, parentId, via, reliable: P.reliable });
    ctx.tokenStage.set(t.id, stage.id);
    ctx.tokenKind.set(t.id, 'paren');
    ctx.tokenHint.set(t.id, '( … ) runs the group in a subshell');
    P.pos++;
    parseSequence(P, true, depth + 1, stage.id, 'subshell');
    let endTok = t;
    const close = P.toks[P.pos];
    if (close && close.type === 'op' && close.value === ')') {
      ctx.tokenStage.set(close.id, stage.id);
      ctx.tokenKind.set(close.id, 'paren');
      ctx.tokenHint.set(close.id, 'End of subshell');
      endTok = close;
      P.pos++;
    }
    const redirs = [];
    while (
      P.pos < P.toks.length &&
      P.toks[P.pos].type === 'op' &&
      isRedirectOp(P.toks[P.pos].value)
    ) {
      endTok = consumeRedirect(P, redirs, stage) || endTok;
    }
    stage.range = [t.start, endTok.end];
    stage.redirects = redirs.map((r) => describeRedirect(ctx, r));
    return stage;
  }

  const assigns = [];
  const words = [];
  const redirs = [];
  const first = t;
  let last = t;
  while (P.pos < P.toks.length) {
    const x = P.toks[P.pos];
    if (x.type === 'word') {
      if (!words.length && x.segs[0] && x.segs[0].t === 'plain' && ASSIGN_RE.test(x.raw))
        assigns.push(x);
      else words.push(x);
      P.pos++;
      last = x;
      continue;
    }
    if (x.type === 'op' && isRedirectOp(x.value)) {
      const r = { op: x, target: null };
      P.pos++;
      const nx = P.toks[P.pos];
      if (nx && nx.type === 'word') {
        r.target = nx;
        P.pos++;
        last = nx;
      } else last = x;
      redirs.push(r);
      continue;
    }
    break;
  }
  if (!assigns.length && !words.length && !redirs.length) {
    P.pos++;
    return null;
  }
  const stage = makeStage(ctx, {
    kind: 'simple',
    depth,
    parentId,
    via,
    reliable: P.reliable,
    range: [first.start, last.end],
  });
  for (const a of assigns) ctx.tokenStage.set(a.id, stage.id);
  for (const w of words) ctx.tokenStage.set(w.id, stage.id);
  for (const r of redirs) {
    ctx.tokenStage.set(r.op.id, stage.id);
    if (r.target) ctx.tokenStage.set(r.target.id, stage.id);
    if (r.op.heredoc) ctx.tokenStage.set(r.op.heredoc.tokId, stage.id);
  }
  analyzeSimple(ctx, stage, assigns, words, redirs);
  return stage;
}

function consumeRedirect(P, redirs, stage) {
  const { ctx } = P;
  const x = P.toks[P.pos];
  const r = { op: x, target: null };
  P.pos++;
  let end = x;
  const nx = P.toks[P.pos];
  if (nx && nx.type === 'word') {
    r.target = nx;
    P.pos++;
    end = nx;
  }
  ctx.tokenStage.set(x.id, stage.id);
  if (r.target) ctx.tokenStage.set(r.target.id, stage.id);
  if (x.heredoc) ctx.tokenStage.set(x.heredoc.tokId, stage.id);
  redirs.push(r);
  return end;
}

/* ═════════════════════════════ 4 · REDIRECTS ═════════════════════════════ */

const REDIR_RE = /^(\d*)(&>>|&>|<<<|<<-|<<|<>|<&|>>|>&|>\||>|<)$/;
const fdName = (fd, dflt) => {
  const f = fd === '' ? dflt : fd;
  return f === '0' ? 'stdin' : f === '1' ? 'stdout' : f === '2' ? 'stderr' : `fd ${f}`;
};

function describeRedirect(ctx, r) {
  const opVal = r.op.value;
  const m = REDIR_RE.exec(opVal);
  const fd = m ? m[1] : '';
  const sym = m ? m[2] : opVal;
  const target = r.target ? r.target.value : '';
  const tl = r.target ? r.target.raw : '';
  const dn = target === '/dev/null';
  let desc = 'Redirect';
  let mode = 'out';
  switch (sym) {
    case '>':
      desc = `Send ${fdName(fd, '1')} to ${tl}${dn ? ' — discarded (black hole)' : ' — overwrites the file'}`;
      break;
    case '>|':
      desc = `Send ${fdName(fd, '1')} to ${tl} — overwrite even with noclobber`;
      break;
    case '>>':
      desc = `Append ${fdName(fd, '1')} to ${tl}${dn ? ' — discarded' : ''}`;
      break;
    case '&>':
      desc = `Send stdout AND stderr to ${tl}${dn ? ' — silence everything' : ' — overwrites the file'}`;
      mode = 'both';
      break;
    case '&>>':
      desc = `Append stdout AND stderr to ${tl}`;
      mode = 'both';
      break;
    case '<':
      desc = `Read ${fdName(fd, '0')} from ${tl}`;
      mode = 'in';
      break;
    case '<>':
      desc = `Open ${tl} for reading AND writing`;
      mode = 'in';
      break;
    case '<<':
      desc = `Heredoc: feed the lines below as stdin until "${target}"`;
      mode = 'heredoc';
      break;
    case '<<-':
      desc = `Heredoc (tabs stripped): feed the lines below as stdin until "${target}"`;
      mode = 'heredoc';
      break;
    case '<<<':
      desc = `Here-string: ${tl} becomes stdin`;
      mode = 'herestr';
      break;
    case '>&':
      mode = 'dup';
      if (/^\d+$/.test(target))
        desc =
          fd === '2' && target === '1'
            ? 'stderr follows stdout — same pipe, same file'
            : `Point ${fdName(fd, '1')} at ${fdName(target, '1')}`;
      else if (target === '-') desc = `Close ${fdName(fd, '1')}`;
      else {
        desc = `Send stdout AND stderr to ${tl}`;
        mode = 'both';
      }
      break;
    case '<&':
      desc = /^\d+$/.test(target)
        ? `Duplicate input from ${fdName(target, '0')}`
        : 'Duplicate input descriptor';
      mode = 'dup-in';
      break;
    default:
      break;
  }
  const out = {
    op: opVal,
    sym,
    fd,
    target: tl,
    targetValue: target,
    desc,
    mode,
    tokenIds: [r.op.id, r.target ? r.target.id : null].filter(Boolean),
    notes: r.target ? tokenNotes(r.target) : [],
    heredoc: r.op.heredoc || null,
    nullSink: dn,
  };
  ctx.tokenKind.set(r.op.id, 'redir');
  ctx.tokenHint.set(r.op.id, desc);
  if (r.target) {
    ctx.tokenKind.set(r.target.id, 'redirtarget');
    ctx.tokenHint.set(r.target.id, desc);
  }
  if (r.op.heredoc) {
    ctx.tokenKind.set(r.op.heredoc.tokId, 'heredoc');
    ctx.tokenHint.set(r.op.heredoc.tokId, `Heredoc body (until ${r.op.heredoc.delimiter})`);
  }
  out.rawTarget = r.target || null;
  return out;
}

/* ═════════════════════════════ 5 · STAGE ANALYSIS ═════════════════════════════ */

const SECOND_LEVEL = {
  docker: {
    system: ['prune', 'df'],
    builder: ['prune'],
    image: ['prune', 'ls'],
    container: ['prune', 'ls'],
    volume: ['prune', 'ls'],
    network: ['prune', 'ls'],
  },
};
const SHELL_RUNNERS = new Set([
  'sh',
  'bash',
  'zsh',
  'dash',
  'ksh',
  'fish',
  'python',
  'python3',
  'perl',
  'ruby',
  'node',
]);

function analyzeSimple(ctx, stage, assigns, words, redirs) {
  const ws = words.slice();
  while (
    ws.length > 1 &&
    ws[0].quote === 'none' &&
    ws[0].segs[0]?.t === 'plain' &&
    PREFIX_KEYWORDS.has(ws[0].value)
  ) {
    const k = ws.shift();
    stage.keywords.push(k.value);
    ctx.tokenKind.set(k.id, 'keyword');
    ctx.tokenHint.set(k.id, `Shell keyword: ${k.value}`);
  }
  for (const tok of assigns) {
    const m = ASSIGN_RE.exec(tok.raw);
    ctx.tokenKind.set(tok.id, 'assign');
    const scope = ws.length ? 'cmd' : 'shell';
    const desc =
      scope === 'cmd'
        ? `Env var set ONLY for this command: ${m[1]}${m[2]}…`
        : `Sets a shell variable (${m[1]}). Not exported to child processes unless you export it.`;
    ctx.tokenHint.set(tok.id, desc);
    stage.assignments.push({
      name: m[1],
      op: m[2],
      value: m[3],
      scope,
      desc,
      tokenIds: [tok.id],
      notes: tokenNotes(tok),
    });
  }
  if (ws.length) buildLayers(ctx, stage, ws, 'command');
  stage.redirects = redirs.map((r) => describeRedirect(ctx, r));
  const toks = [...assigns, ...ws, ...redirs.map((r) => r.target).filter(Boolean)];
  for (const tok of toks) {
    if (tok.skipSubs) continue;
    for (const sub of tok.subs) spawnSub(ctx, stage, sub);
  }
}

function spawnSub(ctx, parent, sub) {
  if (sub.arithmetic || parent.depth >= 4 || ctx.stages.length > 70) return;
  const via =
    sub.kind === '$('
      ? '$( )'
      : sub.kind === '`'
        ? 'backticks'
        : sub.kind === '<('
          ? '<( )'
          : '>( )';
  const ok =
    parent.reliable && ctx.src.slice(sub.bodyStart, sub.bodyStart + sub.body.length) === sub.body;
  parseSource(
    ctx,
    sub.body,
    sub.bodyStart,
    parent.depth + 1,
    parent.id,
    via,
    ok,
    `n${ctx.nested++}_`
  );
}

function spawnScript(ctx, stage, tok) {
  if (stage.depth >= 4 || ctx.stages.length > 70) return;
  let body = tok.value;
  let base = tok.start;
  let ok = false;
  if (tok.segs.length === 1 && (tok.segs[0].t === 'single' || tok.segs[0].t === 'double')) {
    const sg = tok.segs[0];
    base = sg.start + 1;
    body = sg.t === 'double' ? unescapeDouble(sg.text) : sg.text;
    ok = body === sg.text;
  } else ok = tok.value === tok.raw;
  tok.skipSubs = true;
  parseSource(
    ctx,
    body,
    base,
    stage.depth + 1,
    stage.id,
    'sh -c',
    stage.reliable && ok,
    `n${ctx.nested++}_`
  );
}

function buildLayers(ctx, stage, words, role) {
  let rest = words;
  let r = role;
  let guard = 0;
  while (rest && rest.length && guard++ < 6) {
    const layer = explainLayer(ctx, stage, rest, r);
    stage.layers.push(layer);
    for (const ex of layer.execs) buildLayers(ctx, stage, ex, 'exec');
    if (layer.shellScript) spawnScript(ctx, stage, layer.shellScript);
    if (layer.delegate && layer.delegate.length) {
      rest = layer.delegate;
      r = 'command';
      continue;
    }
    break;
  }
}

const isFlagLike = (w) =>
  w.quote === 'none' &&
  w.segs[0]?.t === 'plain' &&
  w.value.length > 1 &&
  w.value.startsWith('-') &&
  w.value !== '--';

function classifyWord(w) {
  const v = w.value;
  if (/^[a-z][a-z0-9+.-]*:\/\//i.test(v)) return 'URL';
  if (/^[\w.-]+@[\w.-]+(:.*)?$/.test(v)) return 'user@host target';
  if (/^[\w.-]+:[^\s]*\//.test(v)) return 'remote host:path';
  if (/^\d+$/.test(v)) return 'Number';
  if (/^(\/|\.\/|\.\.\/|~)/.test(v) || v === '.' || v === '..') return 'Path';
  if (v.includes('/')) return 'Path';
  return 'Argument';
}

const rwx = (d) => `${d & 4 ? 'r' : '-'}${d & 2 ? 'w' : '-'}${d & 1 ? 'x' : '-'}`;
const permWords = (d) =>
  [d & 4 ? 'read' : null, d & 2 ? 'write' : null, d & 1 ? 'exec' : null]
    .filter(Boolean)
    .join('+') || 'nothing';
export function describeMode(v) {
  if (/^[0-7]{3,4}$/.test(v)) {
    const d = v.slice(-3).split('').map(Number);
    const special = v.length === 4 && v[0] !== '0' ? ' (+ setuid/setgid/sticky bit)' : '';
    return `${v} = ${rwx(d[0])}${rwx(d[1])}${rwx(d[2])} — owner: ${permWords(d[0])} · group: ${permWords(d[1])} · others: ${permWords(d[2])}${special}`;
  }
  if (/^[ugoa]*[+\-=][rwxXst]*(,[ugoa]*[+\-=][rwxXst]*)*$/.test(v))
    return `Symbolic mode ${v} — who (u/g/o/a) then + add, − remove, = set`;
  return 'Permission mode';
}

function describeFlagValue(layer, def, label, val) {
  if (!val) return null;
  const t = val.text;
  const c = def ? def.canon : [];
  if (layer.name === 'ssh') {
    const parts = t.split(':');
    if (c.includes('L')) {
      if (parts.length === 3)
        return `Listen on 127.0.0.1:${parts[0]} → forwards to ${parts[1]}:${parts[2]} as seen from the SSH server`;
      if (parts.length === 4)
        return `Listen on ${parts[0]}:${parts[1]} → forwards to ${parts[2]}:${parts[3]} as seen from the SSH server`;
    }
    if (c.includes('R')) {
      if (parts.length === 3)
        return `Server listens on :${parts[0]} → forwards to ${parts[1]}:${parts[2]} from YOUR machine`;
      if (parts.length === 4)
        return `Server listens on ${parts[0]}:${parts[1]} → forwards to ${parts[2]}:${parts[3]} from YOUR machine`;
    }
    if (c.includes('D'))
      return `SOCKS5 proxy on ${parts.length > 1 ? parts[0] + ':' + parts[1] : '127.0.0.1:' + t}`;
  }
  if (layer.name === 'tar' && c.includes('f') && t === '-')
    return '`-` = stream archive to stdout / read it from stdin';
  if (c.includes('X') && layer.name === 'curl') return `HTTP method ${t.toUpperCase()}`;
  return null;
}

function signalFrom(text) {
  const t = String(text).replace(/^SIG/, '');
  if (/^\d+$/.test(t))
    return { num: Number(t), name: SIGNALS[Number(t)] ? SIGNALS[Number(t)][0] : t };
  if (SIGNAL_BY_NAME[t] != null) return { num: SIGNAL_BY_NAME[t], name: t };
  return { num: null, name: t };
}

function explainLayer(ctx, stage, words, role) {
  const head = words[0];
  const name = head.value.replace(/^.*\//, '') || head.value;
  const kb = KB[name] || null;
  const layer = {
    name,
    typed: head.value,
    tokenId: head.id,
    token: head,
    role: role === 'exec' ? 'exec' : kb && kb.kind === 'wrapper' ? 'wrapper' : 'command',
    kind: kb ? kb.kind : 'unknown',
    known: !!kb,
    slug: kb ? kb.slug || kb.name : name,
    summary: kb
      ? kb.summary
      : `Not in the Atlas corpus yet. Try \`${name} --help\` or \`man ${name}\`.`,
    items: [],
    flagSet: new Set(),
    uses: [],
    args: [],
    sub: null,
    sub2: null,
    subKb: null,
    subKb2: null,
    delegate: null,
    execs: [],
    shellScript: null,
    signal: null,
  };
  ctx.tokenKind.set(head.id, layer.role === 'wrapper' ? 'wrapper' : 'cmd');
  ctx.tokenHint.set(head.id, `${name}: ${layer.summary}`);

  const add = (item) => {
    const it = { notes: [], value: null, bundle: null, risk: null, unknown: false, ...item };
    layer.items.push(it);
    for (const id of it.tokenIds)
      if (!ctx.tokenHint.has(id)) ctx.tokenHint.set(id, `${it.label} — ${it.desc}`);
    return it;
  };
  const flagLookup = (t) =>
    (layer.subKb2 && layer.subKb2.flags[t]) ||
    (layer.subKb && layer.subKb.flags[t]) ||
    (kb && kb.flags[t]) ||
    null;
  const numericDesc = () => (layer.subKb && layer.subKb.numeric) || (kb && kb.numeric) || null;
  const unknownDesc = `Unmapped flag — not in the corpus for ${name}. Try \`${name} --help\`.`;

  const useFlag = (def, label, w, val, bundleText) => {
    const canon = def ? def.canon : [label.replace(/^-+/, '')];
    const valueDesc = describeFlagValue(layer, def, label, val);
    add({
      kind: 'flag',
      label,
      desc: def ? def.desc : unknownDesc,
      unknown: !def,
      risk: def ? def.risk : null,
      bundle: bundleText && bundleText.length > 2 ? bundleText : null,
      tokenIds: [w.id, val && val.tok ? val.tok.id : null].filter(Boolean),
      value: val
        ? { text: val.text, notes: val.tok ? tokenNotes(val.tok) : [], desc: valueDesc }
        : null,
    });
    layer.uses.push({
      canon,
      token: w,
      bundle: !!bundleText && bundleText.length > 2,
      label,
      valueTok: val ? val.tok : null,
      valueText: val ? val.text : null,
    });
    for (const cn of canon) layer.flagSet.add(cn);
    ctx.tokenKind.set(w.id, 'flag');
    if (val && val.tok) ctx.tokenKind.set(val.tok.id, 'flagval');
    if (kb && kb.shell && canon.includes('c') && val && val.tok) layer.shellScript = val.tok;
    if (kb && kb.signalCmd && val && canon.some((x) => ['s', 'signal', 'n'].includes(x))) {
      const sg = signalFrom(val.text);
      layer.signal = { ...sg, token: w, valueTok: val.tok };
    }
  };

  /* find has its own grammar */
  if (kb && kb.style === 'find') {
    explainFind(ctx, layer, words, kb, add, flagLookup, useFlag);
    return layer;
  }

  const takeValue = (def, attached, words2, i) => {
    if (!def || !def.arg) return { val: null, ni: i + 1 };
    if (attached != null && attached !== '')
      return { val: { text: attached, tok: null }, ni: i + 1 };
    const nx = words2[i + 1];
    if (nx) return { val: { text: nx.raw, tok: nx }, ni: i + 2 };
    return { val: null, ni: i + 1 };
  };

  const handleFlag = (i) => {
    const w = words[i];
    const text = w.value;
    if (
      kb &&
      kb.signalCmd &&
      /^-(\d{1,2}|SIG[A-Z0-9]+|[A-Z]{3,7})$/.test(text) &&
      !flagLookup(text)
    ) {
      const sg = signalFrom(text.slice(1));
      layer.signal = { ...sg, token: w, valueTok: null };
      const info = SIGNALS[sg.num];
      add({
        kind: 'flag',
        label: text,
        desc: info ? info[1] : `Signal ${sg.name}`,
        risk: sg.num === 9 ? 'high' : null,
        tokenIds: [w.id],
      });
      layer.uses.push({
        canon: [String(sg.num), sg.name],
        token: w,
        bundle: false,
        label: text,
        valueTok: null,
        valueText: null,
      });
      layer.flagSet.add(String(sg.num));
      layer.flagSet.add(sg.name);
      ctx.tokenKind.set(w.id, 'flag');
      return i + 1;
    }
    if (!kb) {
      add({
        kind: 'flag',
        label: text,
        desc: `Flag for ${name} — not in the Atlas corpus.`,
        unknown: true,
        tokenIds: [w.id],
      });
      ctx.tokenKind.set(w.id, 'flag');
      layer.flagSet.add(text.replace(/^-+/, ''));
      return i + 1;
    }
    if (text.startsWith('--')) {
      const eq = text.indexOf('=');
      const nm = eq > -1 ? text.slice(0, eq) : text;
      const def = flagLookup(nm);
      const { val, ni } = takeValue(def, eq > -1 ? text.slice(eq + 1) : null, words, i);
      useFlag(
        def,
        nm,
        w,
        eq > -1 && !(def && def.arg) ? { text: text.slice(eq + 1), tok: null } : val,
        null
      );
      return ni;
    }
    const exact = flagLookup(text);
    if (exact) {
      const { val, ni } = takeValue(exact, null, words, i);
      useFlag(exact, text, w, val, null);
      return ni;
    }
    if (/^-\d+$/.test(text) && numericDesc()) {
      add({
        kind: 'flag',
        label: text,
        desc: numericDesc().replace('NUM', text.slice(1)),
        tokenIds: [w.id],
      });
      layer.uses.push({
        canon: [text.slice(1)],
        token: w,
        bundle: false,
        label: text,
        valueTok: null,
        valueText: null,
      });
      layer.flagSet.add(text.slice(1));
      ctx.tokenKind.set(w.id, 'flag');
      return i + 1;
    }
    if (kb.bundle === false) {
      useFlag(null, text, w, null, null);
      return i + 1;
    }
    return handleBundle(i, w, text.slice(1), text, false);
  };

  const handleBundle = (i, w, chars, bundleText, bsd) => {
    let ni = i + 1;
    for (let k = 0; k < chars.length; k++) {
      const c = chars[k];
      let def = flagLookup(`-${c}`);
      if (bsd && kb.bsdFlags && kb.bsdFlags[c])
        def = {
          ...(def || { names: [`-${c}`], canon: [c], arg: null, risk: null }),
          desc: kb.bsdFlags[c],
        };
      if (def && def.arg) {
        const rest = chars.slice(k + 1);
        const r = takeValue(def, rest, words, i);
        useFlag(def, `-${c}`, w, r.val, bundleText);
        ni = r.ni;
        break;
      }
      useFlag(def, `-${c}`, w, null, bundleText);
    }
    return ni;
  };

  let positional = 0;
  let optionsEnded = false;
  let skipLeft = kb && kb.skip ? kb.skip : 0;
  let i = 1;
  while (i < words.length) {
    const w = words[i];
    if (!optionsEnded && w.raw === '--') {
      add({
        kind: 'sep',
        label: '--',
        desc: 'End of options — everything after is a plain argument.',
        tokenIds: [w.id],
      });
      ctx.tokenKind.set(w.id, 'flag');
      optionsEnded = true;
      i++;
      continue;
    }
    if (!optionsEnded && isFlagLike(w)) {
      i = handleFlag(i);
      continue;
    }

    if (kb && kb.name === 'watch' && words.length - i === 1 && w.quote !== 'none') {
      add({
        kind: 'arg',
        label: w.raw,
        desc: 'Command string, re-run on every tick via sh -c',
        tokenIds: [w.id],
        notes: tokenNotes(w),
      });
      layer.shellScript = w;
      ctx.tokenKind.set(w.id, 'arg');
      i++;
      continue;
    }
    const isCmdV =
      kb && kb.name === 'command' && (layer.flagSet.has('v') || layer.flagSet.has('V'));
    if (kb && kb.wrapper && !isCmdV) {
      if (skipLeft > 0) {
        add({
          kind: 'arg',
          label: w.raw,
          desc: kb.skipLabel || 'Argument',
          tokenIds: [w.id],
          notes: tokenNotes(w),
        });
        ctx.tokenKind.set(w.id, 'arg');
        skipLeft--;
        i++;
        continue;
      }
      if (
        kb.envAssign &&
        w.quote !== 'mixed' &&
        w.segs[0]?.t === 'plain' &&
        ASSIGN_RE.test(w.raw)
      ) {
        const m = ASSIGN_RE.exec(w.raw);
        add({
          kind: 'env',
          label: w.raw,
          desc: `Env var ${m[1]} set for the delegated command`,
          tokenIds: [w.id],
          notes: tokenNotes(w),
        });
        ctx.tokenKind.set(w.id, 'assign');
        i++;
        continue;
      }
      layer.delegate = words.slice(i);
      break;
    }
    if (kb && kb.sub && !layer.sub && positional === 0) {
      layer.sub = w.value;
      layer.subKb = kb.sub[w.value] || null;
      add({
        kind: 'subcommand',
        label: w.raw,
        unknown: !layer.subKb,
        desc: layer.subKb
          ? layer.subKb.summary
          : `Subcommand "${w.value}" isn't in the Atlas corpus yet — try \`${name} ${w.value} --help\`.`,
        tokenIds: [w.id],
      });
      ctx.tokenKind.set(w.id, 'sub');
      i++;
      continue;
    }
    const second = kb && SECOND_LEVEL[kb.name] && SECOND_LEVEL[kb.name][layer.sub];
    if (second && !layer.sub2 && positional === 0 && second.includes(w.value)) {
      layer.sub2 = w.value;
      layer.subKb2 = kb.sub[w.value] || null;
      add({
        kind: 'subcommand',
        label: w.raw,
        desc: layer.subKb2 ? layer.subKb2.summary : 'Sub-action',
        tokenIds: [w.id],
      });
      ctx.tokenKind.set(w.id, 'sub');
      i++;
      continue;
    }
    if (
      kb &&
      kb.bsd &&
      positional === 0 &&
      !layer.sub &&
      w.quote === 'none' &&
      /^[A-Za-z]{2,}$/.test(w.value) &&
      [...w.value].every((c) => flagLookup(`-${c}`) || (kb.bsdFlags && kb.bsdFlags[c]))
    ) {
      i = handleBundle(i, w, w.value, `-${w.value}`, true);
      layer.uses.forEach((u) => {
        if (u.token === w) u.bsdBundle = true;
      });
      continue;
    }

    // positional argument
    let k = positional;
    if (kb && kb.firstArgUnless && kb.firstArgUnless.some((f) => layer.flagSet.has(f))) k += 1;
    const hints = kb && kb.args;
    const hint = hints && hints.length ? hints[Math.min(k, hints.length - 1)] : null;
    let desc = hint || classifyWord(w);
    if (name === 'chmod' && positional === 0 && !layer.flagSet.has('reference'))
      desc = describeMode(w.value);
    else if (name === 'dd' && /^(if|of|bs|count|conv|status|seek|skip)=/.test(w.value)) {
      const key = w.value.split('=')[0];
      desc = {
        if: 'Input source',
        of: 'OUTPUT target — written byte-for-byte',
        bs: 'Block size',
        count: 'Copy only N blocks',
        conv: 'Conversion options',
        status: 'Progress output',
        seek: 'Skip N output blocks',
        skip: 'Skip N input blocks',
      }[key];
    } else if (
      hint &&
      classifyWord(w) !== 'Argument' &&
      classifyWord(w) !== 'Path' &&
      classifyWord(w) !== 'Number'
    )
      desc = `${hint} (${classifyWord(w)})`;
    else if (kb && kb.kind === 'builtin' && name === 'cd' && w.value === '-')
      desc = 'Previous directory';
    add({ kind: 'arg', label: w.raw, desc, tokenIds: [w.id], notes: tokenNotes(w) });
    layer.args.push(w);
    ctx.tokenKind.set(w.id, 'arg');
    positional++;
    i++;
  }
  return layer;
}

function explainFind(ctx, layer, words, kb, add, flagLookup, useFlag) {
  let seenPrimary = false;
  let i = 1;
  while (i < words.length) {
    const w = words[i];
    const t = w.value;
    if (w.raw === '\\(' || w.raw === '\\)') {
      add({
        kind: 'op',
        label: w.raw,
        desc: t === '(' ? 'Open a group of tests' : 'Close the group',
        tokenIds: [w.id],
      });
      ctx.tokenKind.set(w.id, 'flag');
      i++;
      continue;
    }
    if (t === '!' && w.quote === 'none') {
      add({ kind: 'op', label: '!', desc: 'NOT — negate the next test', tokenIds: [w.id] });
      ctx.tokenKind.set(w.id, 'flag');
      i++;
      continue;
    }
    if (isFlagLike(w)) {
      const def = flagLookup(t);
      if (!def) {
        useFlag(null, t, w, null, null);
        seenPrimary = true;
        i++;
        continue;
      }
      seenPrimary = true;
      if (['-exec', '-execdir', '-ok', '-okdir'].includes(t)) {
        let j = i + 1;
        const cmdWords = [];
        let term = null;
        while (j < words.length) {
          const x = words[j];
          if (x.value === ';' && (x.quote !== 'none' || x.hasEsc)) {
            term = x;
            break;
          }
          if (x.value === '+' && j > i + 1 && words[j - 1].value === '{}') {
            term = x;
            break;
          }
          cmdWords.push(x);
          j++;
        }
        const batched = term && term.value === '+';
        const item = add({
          kind: 'primary',
          label: t,
          risk: null,
          desc: `${def.desc}${term ? (batched ? ' — batched: many paths per run (+)' : ' — once per match (\\;)') : ' — missing terminator (\\; or +)'}`,
          tokenIds: [w.id, ...(term ? [term.id] : [])],
        });
        item.value = {
          text: cmdWords.map((x) => x.raw).join(' '),
          notes: [],
          desc: 'Delegated command ↓',
        };
        layer.uses.push({
          canon: [t.slice(1)],
          token: w,
          bundle: false,
          label: t,
          valueTok: null,
          valueText: null,
        });
        layer.flagSet.add(t.slice(1));
        ctx.tokenKind.set(w.id, 'flag');
        if (term) ctx.tokenKind.set(term.id, 'flag');
        layer.execs.push(cmdWords);
        i = term ? j + 1 : j;
        continue;
      }
      let val = null;
      if (def.arg && words[i + 1]) val = words[i + 1];
      const item = add({
        kind: 'primary',
        label: t,
        desc: def.desc,
        risk: def.risk,
        tokenIds: [w.id, val ? val.id : null].filter(Boolean),
      });
      if (val) {
        let notes = tokenNotes(val);
        if (
          val.glob &&
          val.quote === 'none' &&
          ['-name', '-iname', '-path', '-ipath'].includes(t)
        ) {
          notes = notes.filter((n) => n.k !== 'glob');
          notes.push({
            k: 'glob',
            sev: 'warn',
            label: 'GLOB!',
            text: `Unquoted glob: the shell expands it in the CURRENT directory before find runs. Quote it: ${t} "${val.value}".`,
          });
        }
        item.value = { text: val.raw, notes, desc: null };
        ctx.tokenKind.set(val.id, 'flagval');
      }
      layer.uses.push({
        canon: [t.slice(1)],
        token: w,
        bundle: false,
        label: t,
        valueTok: val,
        valueText: val ? val.raw : null,
      });
      layer.flagSet.add(t.slice(1));
      ctx.tokenKind.set(w.id, 'flag');
      i += val ? 2 : 1;
      continue;
    }
    add({
      kind: 'path',
      label: w.raw,
      tokenIds: [w.id],
      notes: tokenNotes(w),
      desc: seenPrimary ? 'Extra argument' : 'Start path — where the search begins',
    });
    layer.args.push(w);
    ctx.tokenKind.set(w.id, 'arg');
    i++;
  }
}

/* ═════════════════════════════ 6 · STAGE POST-PASS ═════════════════════════════ */

function finalizeStages(ctx) {
  const byId = new Map(ctx.stages.map((s) => [s.id, s]));
  ctx.byId = byId;
  const counters = new Map();
  let top = 0;
  for (const s of ctx.stages) {
    if (s.parentId) {
      const p = byId.get(s.parentId);
      p.children.push(s.id);
      const c = (counters.get(p.id) || 0) + 1;
      counters.set(p.id, c);
      s.num = `${p.num}.${c}`;
    } else s.num = String(++top);
  }
  // I/O simulation
  for (const s of ctx.stages) {
    const next = s.next ? byId.get(s.next) : null;
    const prev = s.prev ? byId.get(s.prev) : null;
    const prevPipe = s.connector === '|' || s.connector === '|&';
    const nextPipe = next && (next.connector === '|' || next.connector === '|&');
    const tty = { kind: 'tty', label: 'terminal' };
    const dest = {
      0:
        prevPipe && prev
          ? { kind: 'pipe', label: `pipe from #${prev.num}` }
          : { kind: 'tty', label: 'terminal' },
      1: nextPipe ? { kind: 'pipe', label: `pipe to #${next.num}` } : { ...tty },
      2:
        next && next.connector === '|&'
          ? { kind: 'pipe', label: `pipe to #${next.num}` }
          : { ...tty },
    };
    const fileDest = (t) =>
      t === '/dev/null' ? { kind: 'null', label: '/dev/null' } : { kind: 'file', label: t };
    for (const r of s.redirects) {
      const f = r.fd === '' ? null : Number(r.fd);
      const t = r.targetValue;
      switch (r.sym) {
        case '>':
        case '>>':
        case '>|':
          dest[f == null ? 1 : f] = fileDest(t);
          break;
        case '&>':
        case '&>>':
          dest[1] = fileDest(t);
          dest[2] = { ...dest[1] };
          break;
        case '>&':
          if (/^\d+$/.test(t)) dest[f == null ? 1 : f] = { ...(dest[Number(t)] || tty), dup: true };
          else if (t !== '-') {
            dest[1] = fileDest(t);
            dest[2] = { ...dest[1] };
          }
          break;
        case '<':
          dest[f == null ? 0 : f] = { kind: 'file', label: t };
          break;
        case '<<':
        case '<<-':
          dest[0] = { kind: 'heredoc', label: `heredoc ${t}` };
          break;
        case '<<<':
          dest[0] = { kind: 'herestr', label: 'here-string' };
          break;
        default:
          break;
      }
    }
    s.io = { stdin: dest[0], stdout: dest[1], stderr: dest[2] };
  }
}

export function stageHeadline(s) {
  if (s.kind === 'subshell') return '( subshell )';
  if (!s.layers.length) return s.assignments.length ? `${s.assignments[0].name}=…` : 'redirect';
  return s.layers.map((l) => l.name).join(' -> ');
}

const FLOW_EDGE = {
  '|': { label: 'stdout', kind: 'data' },
  '|&': { label: 'stdout + stderr', kind: 'data' },
  '&&': { label: '&& if exit 0', kind: 'ctl' },
  '||': { label: '|| if it fails', kind: 'ctl' },
  ';': { label: 'then', kind: 'ctl' },
  '&': { label: '& background', kind: 'ctl' },
};

function buildFlow(ctx) {
  const top = ctx.stages.filter((s) => s.depth === 0);
  if (!top.length) return null;
  const nodes = top.map((s) => {
    const lbl =
      s.layers.length > 2
        ? `${s.layers[0].name} -> … -> ${s.layers[s.layers.length - 1].name}`
        : stageHeadline(s);
    const notes = [];
    if (s.io.stdout.kind !== 'pipe' && s.io.stdout.kind !== 'tty')
      notes.push(`out → ${s.io.stdout.label}`);
    if (s.io.stderr.kind !== 'pipe' && s.io.stderr.label !== 'terminal')
      notes.push(`err → ${s.io.stderr.label}${s.io.stderr.dup ? ' (2>&1)' : ''}`);
    if (s.background) notes.push('background');
    return { stageId: s.id, num: s.num, label: lbl, sub: notes.join(' · '), kind: s.kind };
  });
  const edges = top
    .slice(1)
    .map((s) => ({
      to: s.id,
      ...(FLOW_EDGE[s.connector] || FLOW_EDGE[';']),
      op: s.connector || ';',
    }));
  const first = top[0].io.stdin;
  const lastS = top[top.length - 1];
  const errLabel = `${lastS.io.stderr.label}${lastS.io.stderr.dup ? ' (2>&1)' : ''}`;
  return {
    source: { label: 'stdin', sub: first.kind === 'tty' ? 'keyboard / terminal' : first.label },
    nodes,
    edges,
    sink: { out: lastS.io.stdout.label, err: errLabel },
  };
}

/* ═════════════════════════════ 7 · BLAST-RADIUS SCORER ═════════════════════════════ */

export const LEVELS = {
  safe: { id: 'safe', label: 'SAFE', blurb: 'Chill. Nothing destructive spotted.' },
  caution: { id: 'caution', label: 'CAUTION', blurb: 'Read it twice before you hit enter.' },
  cooked: {
    id: 'cooked',
    label: 'COOKED / DESTRUCTIVE',
    blurb: 'This can wreck data, history, or a whole machine.',
  },
};
export const levelFor = (score) =>
  score >= 70 ? LEVELS.cooked : score >= 30 ? LEVELS.caution : LEVELS.safe;

const use = (layer, ...names) => layer.uses.find((u) => u.canon.some((c) => names.includes(c)));
const MAIN_BRANCH = /^(main|master|develop|dev|trunk|production|prod|staging|release(\/.*)?)$/;

function bundleChars(tok) {
  return tok.value.slice(1).split('');
}
function removeTokenEdit(src, tok) {
  // swallow the PRECEDING space so adjacent removals/insertions never overlap
  return { start: tok.start - (src[tok.start - 1] === ' ' ? 1 : 0), end: tok.end, text: '' };
}
function bundleEdit(src, tok, mapFn) {
  const chars = bundleChars(tok).map(mapFn).filter(Boolean);
  const uniq = [...new Set(chars)];
  if (!uniq.length) return removeTokenEdit(src, tok);
  return { start: tok.start, end: tok.end, text: `-${uniq.join('')}` };
}
const replaceEdit = (tok, text) => ({ start: tok.start, end: tok.end, text });

function addRewrite(ctx, stage, rw) {
  if (!stage.reliable) return;
  ctx.rewrites.push({ stageId: stage.id, ...rw });
}

function pipelineStages(ctx, stage) {
  const list = [stage];
  let s = stage;
  while (s.prev && (s.connector === '|' || s.connector === '|&')) {
    s = ctx.byId.get(s.prev);
    list.push(s);
  }
  return list;
}

const RULES = {
  rm({ ctx, stage, layer, add, li }) {
    const rec = use(layer, 'r', 'R', 'recursive');
    const force = use(layer, 'f', 'force');
    const t = layer.args.map((a) => a.value);
    const root = t.some((v) => /^\/(\*|\.\*)?$/.test(v));
    const sys = t.some(
      (v) =>
        /^(~|\$HOME|\$\{HOME\})\/?(\*|\.\*)?$/.test(v) ||
        /^\/(home|etc|usr|var|bin|sbin|boot|lib|lib64|opt|root|srv|sys|dev|proc)\/?\*?$/.test(v)
    );
    const glob =
      layer.args.some((a) => a.glob) || t.some((v) => /^(\.|\.\.|\.\/|\.\/\*|\*|\.\*)$/.test(v));
    const dyn = layer.args.some((a) => a.vars.length || a.subs.length);
    const piped = li > 0 && stage.layers[li - 1].name === 'xargs';
    const np = use(layer, 'no-preserve-root');
    let s = 18;
    let text = 'Permanent delete — no trash, no undo';
    if (np) {
      s = 100;
      text = 'Disables the safety guard on deleting / (--no-preserve-root)';
    } else if (rec && force) {
      if (root) {
        s = 100;
        text = 'Recursive force delete on root — wipes the whole system';
      } else if (sys) {
        s = 96;
        text = 'Recursive force delete on home/system dir';
      } else if (glob) {
        s = 88;
        text = 'Recursive force delete on root/glob — wildcard expands to everything it matches';
      } else if (piped) {
        s = 80;
        text = 'Recursive force delete on piped input — whatever upstream prints gets deleted';
      } else if (dyn) {
        s = 80;
        text =
          'Recursive force delete on a variable path — if it is empty or wrong, the wrong dir dies';
      } else {
        s = 62;
        text = 'Recursive force delete — no prompt, no undo';
      }
    } else if (rec) {
      if (root || sys) {
        s = 90;
        text = 'Recursive delete on root/system dir';
      } else if (glob) {
        s = 55;
        text = 'Recursive delete on a glob — expands to everything it matches';
      } else {
        s = 42;
        text = 'Recursive delete — whole directories vanish for good';
      }
    } else if (force) {
      s = 30;
      text = 'Force delete skips every prompt';
    } else if (glob) {
      s = 26;
      text = 'Glob delete — wildcard expands before rm runs; preview it with echo';
    }
    if (layer.role === 'exec' && s < 40) {
      s = 40;
      text = 'find -exec rm deletes every match — dry-run with -print first';
    }
    add(s, text, { rule: 'rm' });
    if (rec && force && !np) {
      const edits = [];
      if (force.bundle) edits.push(bundleEdit(ctx.src, force.token, (c) => (c === 'f' ? 'i' : c)));
      else if (force.token.value === '--force')
        edits.push(replaceEdit(force.token, '--interactive'));
      else edits.push(replaceEdit(force.token, '-i'));
      addRewrite(ctx, stage, {
        id: 'rm-rf',
        from: force.bundle ? force.token.value : force.token.value,
        to: edits[0].text || '(removed)',
        why: 'Asks before every delete instead of silently nuking',
        edits,
        fromLabel: 'rm -rf',
        toLabel: 'rm -ri',
      });
    }
  },

  chmod({ ctx, stage, layer, add }) {
    const mode = layer.args[0];
    if (!mode || layer.flagSet.has('reference')) return;
    const v = mode.value;
    const recur = use(layer, 'R', 'recursive');
    const rootT = layer.args.slice(1).some((a) => /^\/(\*)?$/.test(a.value));
    let s = 12;
    let text = 'Changes file permissions';
    let newMode = null;
    if (/^0?777$/.test(v) || /^(a|ugo)?\+rwx$/.test(v) || v === 'a=rwx') {
      s = recur ? 78 : 58;
      text = recur
        ? 'Recursive world-writable 777 — every file under it becomes editable by anyone'
        : 'World-writable 777 — any user can read, write & execute';
      newMode = /^0777$/.test(v) ? '0755' : /^\d+$/.test(v) ? '755' : 'u=rwx,go=rx';
    } else if (/^[0-7]{3,4}$/.test(v) && /[2367]/.test(v.slice(-1))) {
      s = recur ? 62 : 48;
      text = 'World-writable permissions — any user can modify';
      const d = v.slice(-3).split('').map(Number);
      newMode = `${v.length === 4 ? v[0] : ''}${d[0]}${d[1] & 5}${d[2] & 5}`;
    } else if (/^[0-7]{4}$/.test(v) && parseInt(v[0], 8) & 6) {
      s = 55;
      text = 'Sets setuid/setgid — privilege escalation vector';
    } else if (/^[ugoa]*\+[rwxXt]*s/.test(v)) {
      s = 55;
      text = 'Sets setuid/setgid — privilege escalation vector';
    } else if (/^(a|o|go|ugo)\+[rxXst]*w/.test(v)) {
      s = 44;
      text = 'World-writable bit — any user can modify';
      newMode = v.replace(/^[a-z]+\+/, 'u+');
    } else if (recur) {
      s = 30;
      text = 'Recursive permission change touches every file under it';
    }
    if (rootT && recur) {
      s = Math.max(s, 95);
      text = 'Recursive chmod on root — breaks the whole system';
    }
    add(s, text, { rule: 'chmod' });
    if (newMode && mode.quote === 'none' && mode.value === mode.raw) {
      addRewrite(ctx, stage, {
        id: 'chmod',
        from: v,
        to: newMode,
        why: 'Owner keeps full access; group/others lose write',
        edits: [replaceEdit(mode, newMode)],
        fromLabel: `chmod ${v}`,
        toLabel: `chmod ${newMode}`,
      });
    }
  },

  chown({ layer, add }) {
    const recur = use(layer, 'R', 'recursive');
    const t = layer.args.slice(1).map((a) => a.value);
    if (recur && t.some((v) => /^\/(\*|etc|usr|var|bin|home|boot)?\/?$/.test(v)))
      add(92, 'Recursive ownership change on root/system dir', { rule: 'chown' });
    else if (recur)
      add(40, 'Recursive chown rewrites ownership of everything under it', { rule: 'chown' });
    else add(14, 'Changes who owns the file', { rule: 'chown' });
  },

  git({ ctx, stage, layer, add }) {
    const sub = layer.sub;
    if (sub === 'push') {
      const force = use(layer, 'f', 'force');
      const lease = use(layer, 'force-with-lease', 'force-if-includes');
      const refs = layer.args.map((a) => a.value);
      const plus = layer.args.find(
        (a) => a.value.length > 1 && a.value.startsWith('+') && a.quote === 'none'
      );
      const branch = refs
        .map((v) => v.replace(/^\+/, '').replace(/^.*:/, ''))
        .find((v) => MAIN_BRANCH.test(v));
      if (use(layer, 'mirror'))
        add(88, 'git push --mirror overwrites AND deletes remote refs to match local', {
          rule: 'git-push',
        });
      else if (force) {
        add(
          branch ? 92 : 80,
          `Force push rewrites shared history${branch ? ` — straight into ${branch}` : ''}`,
          { rule: 'git-push' }
        );
        const edits = [];
        if (force.bundle) {
          const rest = [...new Set(bundleChars(force.token).filter((c) => c !== 'f'))].join('');
          edits.push(
            replaceEdit(force.token, rest ? `-${rest} --force-with-lease` : '--force-with-lease')
          );
        } else edits.push(replaceEdit(force.token, '--force-with-lease'));
        addRewrite(ctx, stage, {
          id: 'git-force',
          from: force.token.value,
          to: '--force-with-lease',
          why: 'Still force-pushes, but aborts if someone else pushed first',
          edits,
          fromLabel: 'git push --force',
          toLabel: 'git push --force-with-lease',
        });
      } else if (plus) {
        add(78, 'Force push (+refspec) rewrites shared history', { rule: 'git-push' });
        if (plus.value === plus.raw)
          addRewrite(ctx, stage, {
            id: 'git-plus',
            from: plus.raw,
            to: plus.raw.slice(1),
            why: 'Drops the implicit force',
            edits: [replaceEdit(plus, plus.raw.slice(1))],
            fromLabel: plus.raw,
            toLabel: plus.raw.slice(1),
          });
      } else if (use(layer, 'd', 'delete'))
        add(55, 'Deletes a branch or tag on the remote', { rule: 'git-push' });
      else if (use(layer, 'prune'))
        add(60, 'git push --prune deletes remote refs that have no local twin', {
          rule: 'git-push',
        });
      else if (lease)
        add(34, 'Force-with-lease still rewrites history, but aborts if the remote moved', {
          rule: 'git-push',
        });
      else if (use(layer, 'no-verify'))
        add(30, 'Skips pre-push hooks (tests, lint) — ship at your own risk', { rule: 'git-push' });
      else add(10, 'Uploads commits to the remote', { rule: 'git-push' });
    } else if (sub === 'reset') {
      const hard = use(layer, 'hard');
      if (hard) {
        add(68, 'git reset --hard — uncommitted work is gone for good', { rule: 'git-reset' });
        addRewrite(ctx, stage, {
          id: 'git-reset',
          from: '--hard',
          to: '--keep',
          why: 'Moves HEAD but refuses to clobber your uncommitted changes',
          edits: [replaceEdit(hard.token, '--keep')],
          fromLabel: 'git reset --hard',
          toLabel: 'git reset --keep',
        });
      } else add(14, 'Moves HEAD / unstages — files on disk are kept', { rule: 'git-reset' });
    } else if (sub === 'clean') {
      const f = use(layer, 'f', 'force');
      const n = use(layer, 'n', 'dry-run');
      if (n)
        add(6, 'Dry run — lists what would be deleted, deletes nothing', { rule: 'git-clean' });
      else if (f) {
        add(
          use(layer, 'x') ? 72 : 64,
          `git clean -f deletes untracked files for good${use(layer, 'x') ? ' — plus ignored ones (.env, build output)' : ''}`,
          { rule: 'git-clean' }
        );
        const e = f.bundle
          ? bundleEdit(ctx.src, f.token, (c) => (c === 'f' ? 'n' : c))
          : replaceEdit(f.token, f.token.value === '--force' ? '--dry-run' : '-n');
        addRewrite(ctx, stage, {
          id: 'git-clean',
          from: f.token.value,
          to: e.text,
          why: 'Dry run first — see what would die',
          edits: [e],
          fromLabel: 'git clean -f',
          toLabel: 'git clean -n',
        });
      } else add(12, 'git clean without -f refuses to run', { rule: 'git-clean' });
    } else if (sub === 'checkout' || sub === 'restore') {
      if (layer.args.some((a) => a.value === '.' || a.value === ':/'))
        add(52, 'Throws away every unstaged change in the tree', { rule: 'git-restore' });
      else if (use(layer, 'f', 'force'))
        add(50, 'Checkout --force discards local changes', { rule: 'git-restore' });
      else add(12, 'Switches branch / restores files', { rule: 'git-restore' });
    } else if (sub === 'branch') {
      const D = layer.uses.find((u) => u.label === '-D');
      if (D) {
        add(42, 'Force-deletes a branch even if it is unmerged', { rule: 'git-branch' });
        const e = D.bundle
          ? bundleEdit(ctx.src, D.token, (c) => (c === 'D' ? 'd' : c))
          : replaceEdit(D.token, '-d');
        addRewrite(ctx, stage, {
          id: 'git-branch',
          from: '-D',
          to: '-d',
          why: 'Refuses to delete unmerged work',
          edits: [e],
          fromLabel: 'git branch -D',
          toLabel: 'git branch -d',
        });
      } else add(8, 'Lists, creates or renames branches', { rule: 'git-branch' });
    } else if (sub === 'filter-branch')
      add(85, 'Rewrites every commit in history', { rule: 'git' });
    else if (sub === 'rebase')
      add(34, 'Rewrites commit history — avoid on shared branches', { rule: 'git' });
    else if (sub === 'commit' && use(layer, 'amend'))
      add(30, 'Amend rewrites the last commit — do not do it after pushing', { rule: 'git' });
    else if (sub === 'commit' && use(layer, 'n', 'no-verify'))
      add(28, 'Skips pre-commit hooks', { rule: 'git' });
    else if (sub === 'stash' && layer.args.some((a) => ['drop', 'clear'].includes(a.value)))
      add(46, 'Dropping stashes is hard to undo', { rule: 'git' });
    else if (sub === 'gc' && use(layer, 'prune'))
      add(40, 'Prunes unreachable objects permanently', { rule: 'git' });
    else if (['status', 'log', 'diff', 'show', 'blame', 'fetch', 'remote', 'reflog'].includes(sub))
      add(4, 'Read-only (or fetch-only) git operation', { rule: 'git' });
  },

  kill(a) {
    killRule(a);
  },
  pkill(a) {
    killRule(a);
  },
  killall(a) {
    killRule(a);
  },

  dd({ layer, add }) {
    const out = layer.args.find((a) => /^of=/.test(a.value));
    if (out && /^of=\/dev\/(sd|hd|nvme|vd|xvd|mmcblk|disk|rdisk)/.test(out.value))
      add(100, 'Raw write to a block device — wipes the disk', { rule: 'dd' });
    else if (out) add(45, 'dd overwrites its output target byte-for-byte', { rule: 'dd' });
    else add(20, 'dd reads/writes raw bytes', { rule: 'dd' });
  },
  shred({ add }) {
    add(80, 'Overwrites data so it cannot be recovered', { rule: 'shred' });
  },
  wipefs({ add }) {
    add(95, 'Erases filesystem signatures — the disk looks empty', { rule: 'wipefs' });
  },
  truncate({ add }) {
    add(40, 'Truncates files to a size — data past it is lost', { rule: 'truncate' });
  },
  crontab({ layer, add }) {
    if (use(layer, 'r'))
      add(58, 'crontab -r deletes ALL your cron jobs without asking', { rule: 'crontab' });
  },
  shutdown({ add }) {
    add(70, 'Takes the machine down', { rule: 'power' });
  },
  reboot({ add }) {
    add(70, 'Reboots the machine', { rule: 'power' });
  },
  halt({ add }) {
    add(70, 'Halts the machine', { rule: 'power' });
  },
  poweroff({ add }) {
    add(70, 'Powers the machine off', { rule: 'power' });
  },
  eval({ stage, ctx, add }) {
    const dl = ctx.stages.some(
      (c) => c.parentId === stage.id && c.layers.some((l) => l.name === 'curl' || l.name === 'wget')
    );
    if (dl) add(88, 'eval on downloaded code — runs a remote script blind', { rule: 'eval' });
    else add(50, 'eval re-parses a string as code — injection risk', { rule: 'eval' });
  },

  docker({ ctx, stage, layer, add }) {
    const sub = layer.sub;
    const sub2 = layer.sub2;
    const prune = sub === 'prune' || sub2 === 'prune';
    const all = use(layer, 'a', 'all');
    const force = use(layer, 'f', 'force');
    const vol = use(layer, 'volumes');
    if (prune) {
      const what = sub === 'prune' ? 'system' : sub;
      let s = 40;
      let text = `docker ${what} prune deletes unused ${what === 'system' ? 'objects' : what + 's'}`;
      if (what === 'system' && vol) {
        s = 85;
        text = 'Wipes unused images, containers, networks AND volumes (data!)';
      } else if (what === 'system' && all) {
        s = 70;
        text = 'Deletes every unused image, container & network';
      } else if (what === 'volume') {
        s = 66;
        text = 'Deletes unused volumes — the data inside is gone';
      } else if (what === 'builder' && all) {
        s = 48;
        text = 'Clears the entire build cache — next build starts cold';
      } else if (what === 'image' && all) {
        s = 52;
        text = 'Deletes every unused image';
      }
      if (force) s = Math.min(100, s + 8);
      add(s, text, { rule: 'docker-prune' });
      if (all || force || vol) {
        const perTok = new Map();
        const edits = [];
        for (const u of layer.uses) {
          if (!u.canon.some((c) => ['a', 'all', 'f', 'force', 'volumes'].includes(c))) continue;
          if (u.bundle) {
            const rec = perTok.get(u.token.id) || { token: u.token, rm: new Set() };
            rec.rm.add(u.canon.includes('a') ? 'a' : 'f');
            perTok.set(u.token.id, rec);
          } else edits.push(removeTokenEdit(ctx.src, u.token));
        }
        for (const rec of perTok.values())
          edits.push(bundleEdit(ctx.src, rec.token, (c) => (rec.rm.has(c) ? null : c)));
        if (!use(layer, 'filter'))
          edits.push({
            start: stage.range[1],
            end: stage.range[1],
            text: ' --filter "until=168h"',
          });
        addRewrite(ctx, stage, {
          id: 'docker-prune',
          from: 'prune -af --volumes',
          to: 'prune --filter "until=168h"',
          why: 'Only things unused for 7+ days, keeps volumes, asks before deleting',
          edits,
          fromLabel: `docker ${what} prune -af`,
          toLabel: `docker ${what} prune --filter until=168h`,
        });
      }
    } else if (sub === 'rm' && (force || layer.args.some((a) => a.subs.length)))
      add(66, 'Force-removes containers — running ones get killed first', { rule: 'docker' });
    else if (sub === 'rmi' && force)
      add(48, 'Force-removes images even if containers use them', { rule: 'docker' });
    else if (sub === 'kill')
      add(45, 'SIGKILLs containers with no graceful shutdown', { rule: 'docker' });
    else if (sub === 'run' && use(layer, 'privileged'))
      add(60, '--privileged gives the container near-root access to the host', { rule: 'docker' });
    else if (
      sub === 'run' &&
      layer.uses.some((u) => u.canon.includes('v') && /^\/:/.test(u.valueText || ''))
    )
      add(70, 'Mounts the host root filesystem into a container', { rule: 'docker' });
    else if (['ps', 'logs', 'images', 'df', 'pull', 'build', 'exec'].includes(sub))
      add(
        sub === 'exec' ? 22 : 6,
        sub === 'exec'
          ? 'Runs a command inside a live container'
          : 'Low-impact container operation',
        { rule: 'docker' }
      );
  },

  kubectl({ layer, add }) {
    const sub = layer.sub;
    const all = use(layer, 'all');
    const A = use(layer, 'A', 'all-namespaces');
    const res = layer.args[0] ? layer.args[0].value : '';
    if (sub === 'delete') {
      if (all && A)
        add(96, 'kubectl delete --all -A wipes every matching resource in every namespace', {
          rule: 'kubectl',
        });
      else if (all || A)
        add(88, 'kubectl delete with --all / -A hits every matching resource', { rule: 'kubectl' });
      else if (/^(ns|namespaces?)$/.test(res))
        add(80, 'Deleting a namespace deletes EVERYTHING inside it', { rule: 'kubectl' });
      else if (/^(pvc|pv|persistentvolumeclaims?|persistentvolumes?)$/.test(res))
        add(74, 'Deleting storage claims can destroy data', { rule: 'kubectl' });
      else if (
        use(layer, 'force') &&
        layer.uses.some((u) => u.canon.includes('grace-period') && u.valueText === '0')
      )
        add(62, 'Force delete with grace-period=0 skips cleanup and can leave zombie state', {
          rule: 'kubectl',
        });
      else if (/^(nodes?)$/.test(res))
        add(72, 'Deleting a node evicts everything scheduled on it', { rule: 'kubectl' });
      else if (/^(deploy|deployments?|sts|statefulsets?|ds|daemonsets?|svc|services?)$/.test(res))
        add(52, 'Deletes a workload/service — traffic drops until it is re-applied', {
          rule: 'kubectl',
        });
      else
        add(40, 'Deletes live resources — pods usually respawn, other things do not', {
          rule: 'kubectl',
        });
    } else if (sub === 'drain') add(55, 'Evicts every pod from the node', { rule: 'kubectl' });
    else if (sub === 'apply' || sub === 'patch' || sub === 'edit' || sub === 'replace')
      add(32, 'Changes live cluster state — run `kubectl diff` first', { rule: 'kubectl' });
    else if (sub === 'scale')
      add(32, 'Changes replica counts on a live workload', { rule: 'kubectl' });
    else if (sub === 'exec') add(24, 'Runs a command inside a live container', { rule: 'kubectl' });
    else if (sub === 'rollout')
      add(30, 'Rollout operations restart or revert a workload', { rule: 'kubectl' });
    else add(5, 'Read-only cluster query', { rule: 'kubectl' });
  },

  find({ layer, add }) {
    if (use(layer, 'delete'))
      add(58, 'find -delete removes every match — no prompt. Dry-run with -print first', {
        rule: 'find',
      });
    else if (layer.uses.some((u) => ['exec', 'execdir'].includes(u.canon[0])))
      add(22, 'find -exec runs a command on every match', { rule: 'find' });
  },
  curl({ layer, add }) {
    if (use(layer, 'k', 'insecure'))
      add(36, 'TLS certificate verification is disabled (-k)', { rule: 'curl' });
    else if (
      layer.uses.some(
        (u) => u.canon.includes('X') && /^(DELETE|PUT|PATCH)$/i.test(u.valueText || '')
      )
    )
      add(44, 'State-changing HTTP method — modifies or removes a remote resource', {
        rule: 'curl',
      });
  },
  wget({ layer, add }) {
    if (use(layer, 'no-check-certificate'))
      add(36, 'TLS certificate verification is disabled', { rule: 'wget' });
  },
  ssh({ layer, add }) {
    for (const u of layer.uses) {
      const c = u.canon;
      const parts = (u.valueText || '').split(':');
      if (c.includes('L') && parts.length === 4 && /^(0\.0\.0\.0|\*|::)$/.test(parts[0]))
        add(52, 'Tunnel bound to all interfaces — anyone on your network can use it', {
          rule: 'ssh',
        });
      else if (c.includes('L') || c.includes('D'))
        add(16, 'Opens a port forward through the SSH session (closes when ssh exits)', {
          rule: 'ssh',
        });
      else if (c.includes('R'))
        add(32, 'Remote forward exposes a local service to the remote machine', { rule: 'ssh' });
      else if (c.includes('g'))
        add(45, '-g lets other hosts use your forwarded ports', { rule: 'ssh' });
      else if (c.includes('A'))
        add(30, 'Agent forwarding lets the remote host use your keys', { rule: 'ssh' });
      else if (c.includes('o') && /StrictHostKeyChecking=(no|off)/i.test(u.valueText || ''))
        add(42, 'Host-key checking disabled — easy MITM target', { rule: 'ssh' });
    }
    if (layer.args.length > 1) add(14, 'Runs a command on the remote machine', { rule: 'ssh' });
  },
  rsync({ layer, add }) {
    const dry = use(layer, 'n', 'dry-run');
    if (dry) add(8, 'Dry run — shows what would change, changes nothing', { rule: 'rsync' });
    else if (use(layer, 'delete'))
      add(60, 'rsync --delete removes destination files that are missing from the source', {
        rule: 'rsync',
      });
    else if (use(layer, 'remove-source-files'))
      add(55, 'Deletes source files after transferring them', { rule: 'rsync' });
  },
  sed({ layer, add }) {
    if (use(layer, 'i', 'in-place'))
      add(28, 'sed -i edits files in place — the original is overwritten (try -i.bak)', {
        rule: 'sed',
      });
  },
  systemctl({ layer, add }) {
    const s = layer.sub;
    if (['stop', 'disable', 'mask', 'kill'].includes(s))
      add(44, `systemctl ${s} takes a service down — dependents may break`, { rule: 'systemctl' });
    else if (s === 'restart') add(34, 'Restarting causes a short outage', { rule: 'systemctl' });
    else if (s === 'reload')
      add(18, 'Asks the service to re-read its config', { rule: 'systemctl' });
  },
  npm({ layer, add }) {
    if (layer.sub === 'publish')
      add(46, 'Publishes to a public registry — hard to take back', { rule: 'npm' });
    else if (use(layer, 'g', 'global'))
      add(24, 'Installs globally — touches system-level directories', { rule: 'npm' });
  },
  npx({ add }) {
    add(30, 'Downloads and runs remote package code', { rule: 'npx' });
  },
  sudo({ layer, add }) {
    if (use(layer, 'i', 'login', 's', 'shell') && !layer.delegate)
      add(44, 'Opens an interactive root shell', { rule: 'sudo' });
  },
  tee({ layer, add, stage }) {
    const sys = layer.args.find((a) => /^\/(etc|boot|usr|bin|sbin|lib)\//.test(a.value));
    const priv = stage.layers.some((l) => l.name === 'sudo' || l.name === 'doas');
    if (sys)
      add(
        use(layer, 'a', 'append') ? 40 : 50,
        `Writes to a system file${use(layer, 'a', 'append') ? ' (append)' : ' — overwrites it'}${priv ? ' as root' : ''}`,
        { rule: 'tee' }
      );
  },
};

function killRule({ ctx, stage, layer, add, li, fed }) {
  const sig = layer.signal;
  const targets = layer.args.map((a) => a.value);
  const prior = li > 0 ? stage.layers[li - 1].name : null;
  if (sig && sig.num === 9) {
    let s = 55;
    let text = 'SIGKILL (-9) — no cleanup, no flush. Can corrupt state and orphan children';
    if (targets.includes('-1')) {
      s = 100;
      text = 'kill -9 -1 signals every process you can touch';
    } else if (targets.includes('1')) {
      s = 98;
      text = 'Killing PID 1 takes the whole system / container down';
    } else if (layer.name !== 'kill') {
      s = 64;
      text = `${layer.name} -9 matches by name — may hit more than you think, with no cleanup`;
    } else if (prior === 'xargs' || fed || layer.args.some((a) => a.subs.length)) {
      s = 62;
      text = 'SIGKILL on a dynamic PID list — whatever matches dies with no cleanup';
    }
    add(s, text, { rule: 'kill' });
    const edits = [];
    if (sig.valueTok) edits.push(replaceEdit(sig.valueTok, '15'));
    else if (sig.token.value === sig.token.raw) edits.push(replaceEdit(sig.token, '-15'));
    if (edits.length)
      addRewrite(ctx, stage, {
        id: 'kill-9',
        from: sig.valueTok ? sig.valueTok.raw : sig.token.raw,
        to: sig.valueTok ? '15' : '-15',
        why: 'SIGTERM lets the process clean up and exit; escalate to -9 only if it ignores it',
        edits,
        fromLabel: 'kill -9',
        toLabel: 'kill -15',
      });
  } else if (layer.name !== 'kill')
    add(30, `${layer.name} matches processes by name — double-check the pattern`, { rule: 'kill' });
  else add(12, 'Sends a polite stop signal (SIGTERM)', { rule: 'kill' });
}

function scoreStage(ctx, stage) {
  const reasons = [];
  const add = (score, text, extra = {}) =>
    reasons.push({ score, text, stageId: stage.id, ...extra });
  const privileged = stage.layers.some((l) => l.name === 'sudo' || l.name === 'doas');
  const fed = stage.connector === '|' || stage.connector === '|&';

  stage.layers.forEach((layer, li) => {
    const fn =
      (Object.prototype.hasOwnProperty.call(RULES, layer.name) ? RULES[layer.name] : null) ||
      (layer.name.startsWith('mkfs')
        ? ({ add: a }) => a(98, 'Formats a device — erases the filesystem on it', { rule: 'mkfs' })
        : null);
    if (fn) fn({ ctx, stage, layer, add, li, fed });
  });

  // curl | sh and friends
  if (fed && stage.prev) {
    const prev = ctx.byId.get(stage.prev);
    const dl =
      prev &&
      prev.layers.find(
        (l) =>
          l.name === 'curl' ||
          (l.name === 'wget' && l.uses.some((u) => u.canon.includes('O') && u.valueText === '-'))
      );
    const sh = stage.layers.find(
      (l) => SHELL_RUNNERS.has(l.name) && !l.shellScript && (l.args.length === 0 || use(l, 's'))
    );
    if (dl && sh) {
      add(92, 'Pipes a remote script straight into a shell — runs code you never read', {
        rule: 'pipe-sh',
      });
      const dlText = ctx.src.slice(prev.range[0], prev.range[1]);
      const prefix = ctx.src.slice(stage.range[0], sh.token.start) + sh.token.raw;
      const flagOut = dl.name === 'wget' ? '-O' : '-o';
      const text = `${dlText} ${flagOut} /tmp/install.sh && less /tmp/install.sh && ${prefix} /tmp/install.sh`;
      if (prev.reliable && stage.reliable && prev.depth === stage.depth) {
        ctx.rewrites.push({
          stageId: stage.id,
          id: 'curl-sh',
          from: `${dl.name} … | ${sh.name}`,
          to: 'download → review → run',
          why: 'Saves the script, lets you read it in less, then runs it only after you quit the pager',
          edits: [{ start: prev.range[0], end: stage.range[1], text }],
          fromLabel: `${dl.name} | ${sh.name}`,
          toLabel: `${dl.name} -o file && less file && ${sh.name} file`,
        });
      }
    }
  }
  // sh -c "$(curl ...)"
  const sc = stage.layers.find((l) => l.shellScript);
  if (
    sc &&
    ctx.stages.some(
      (c) => c.parentId === stage.id && c.layers.some((l) => l.name === 'curl' || l.name === 'wget')
    )
  )
    add(88, 'Runs a downloaded script blind inside sh -c', { rule: 'sh-c-curl' });

  // redirects
  for (const r of stage.redirects) {
    const t = r.targetValue;
    if (!t) continue;
    const trunc = ['>', '>|', '&>'].includes(r.sym);
    const app = ['>>', '&>>'].includes(r.sym);
    if (!trunc && !app) continue;
    if (t === '/dev/null' || /^\/dev\/(tty|stdout|stderr|fd\/)/.test(t)) continue;
    if (/^\/dev\/(sd|hd|nvme|vd|xvd|mmcblk|disk)/.test(t))
      add(100, 'Redirect writes straight onto a block device', { rule: 'redir' });
    else if (/^\/(etc|boot|bin|sbin|usr|lib)\//.test(t))
      add(trunc ? 74 : 52, `${trunc ? 'Truncates & overwrites' : 'Appends to'} a system file`, {
        rule: 'redir',
      });
    else if (trunc) {
      const same =
        !r.rawTarget || r.rawTarget.vars.length || r.rawTarget.subs.length
          ? false
          : pipelineStages(ctx, stage).some((s) =>
              s.layers.some((l) => l.args.some((a) => a.value === t))
            );
      if (same)
        add(72, 'Reads and truncates the same file — you end up with an empty file', {
          rule: 'redir-same',
        });
      else add(14, 'Overwrites the target file if it already exists', { rule: 'redir' });
    }
  }

  let base = 0;
  let baseText = '';
  if (!reasons.length) {
    const kbs = stage.layers.map((l) => (KB[l.name] ? (KB[l.name].base ?? 6) : 10));
    if (stage.kind === 'subshell') {
      base = 0;
      baseText = 'Subshell wrapper — risk lives in what is inside';
    } else if (!stage.layers.length) {
      base = 4;
      baseText = 'Variable assignment / redirect only';
    } else if (stage.layers.some((l) => !l.known && l.kind === 'unknown')) {
      base = 10;
      baseText = `${stage.layers.find((l) => !l.known).name} is not in the Atlas corpus — cannot vouch for it`;
    } else {
      base = Math.max(...kbs);
      baseText =
        base <= 8
          ? 'Read-only / low-impact — nothing destructive spotted'
          : 'Low impact — no destructive flags spotted';
    }
    add(base, baseText, { rule: 'base' });
  }
  const max = Math.max(...reasons.map((r) => r.score));
  let score = max;
  if (privileged && max >= 15) {
    score = Math.min(100, max + 10);
    reasons.push({
      score: 0,
      bonus: 10,
      text: 'Runs as root (sudo) — mistakes hit system files',
      stageId: stage.id,
      rule: 'sudo',
    });
  }
  stage.risk = { score, level: levelFor(score).id, reasons };
}

function scoreAll(ctx) {
  for (const s of ctx.stages) scoreStage(ctx, s);
  const scores = ctx.stages.map((s) => s.risk.score);
  let score = scores.length ? Math.max(...scores) : 0;
  const hot = scores.filter((x) => x >= 30).length;
  if (hot > 1) score = Math.min(100, score + Math.min(8, (hot - 1) * 3));
  const reasons = [];
  for (const s of ctx.stages) for (const r of s.risk.reasons) if (!r.bonus) reasons.push(r);
  if (/:\s*\(\s*\)\s*\{[^}]*:\s*\|\s*:/.test(ctx.src)) {
    score = 100;
    reasons.push({
      score: 100,
      text: 'Fork bomb — exhausts the process table until the machine locks up',
      stageId: ctx.stages[0] ? ctx.stages[0].id : null,
      rule: 'forkbomb',
    });
  }
  reasons.sort((a, b) => b.score - a.score);
  const seen = new Set();
  const uniq = reasons.filter((r) => {
    const k = `${r.stageId}|${r.text}`;
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
  const meaningful = uniq.filter((r) => r.score >= 20);
  const lvl = levelFor(score);
  const shown = meaningful.length ? meaningful : uniq.slice(0, 1);
  return {
    score,
    level: lvl.id,
    label: lvl.label,
    blurb: lvl.blurb,
    primary: shown[0] || null,
    reasons: shown,
  };
}

/* ═════════════════════════════ 8 · SAFER REWRITE ENGINE ═════════════════════════════ */

export function applyEdits(src, edits) {
  const sorted = [...edits].sort((a, b) => b.start - a.start || b.end - a.end);
  let out = src;
  let limit = Infinity;
  for (const e of sorted) {
    if (e.end > limit) continue;
    out = out.slice(0, e.start) + e.text + out.slice(e.end);
    limit = e.start;
  }
  return out;
}

function buildRewrite(ctx) {
  if (!ctx.rewrites.length) return null;
  // bigger (multi-stage) rewrites first so they win overlaps
  const ordered = [...ctx.rewrites].sort(
    (a, b) => b.edits[0].end - b.edits[0].start - (a.edits[0].end - a.edits[0].start)
  );
  const taken = [];
  const used = [];
  for (const rw of ordered) {
    const lo = Math.min(...rw.edits.map((e) => e.start));
    const hi = Math.max(...rw.edits.map((e) => e.end));
    if (taken.some(([a, b]) => lo < b && hi > a)) continue;
    taken.push([lo, hi]);
    used.push(rw);
  }
  used.sort((a, b) => a.edits[0].start - b.edits[0].start);
  const text = applyEdits(
    ctx.src,
    used.flatMap((r) => r.edits)
  );
  if (text === ctx.src) return null;
  return {
    text,
    changes: used.map((r) => ({
      id: r.id,
      from: r.fromLabel,
      to: r.toLabel,
      why: r.why,
      stageId: r.stageId,
    })),
  };
}

/* ═════════════════════════════ 9 · PUBLIC API ═════════════════════════════ */

const OP_HINTS = {
  '|': 'Pipe: stdout of the left side → stdin of the right side',
  '|&': 'Pipe stdout AND stderr into the next command',
  '&&': 'AND: next command runs only if the previous exited 0',
  '||': 'OR: next command runs only if the previous failed',
  ';': 'Sequence: run the next command regardless',
  ';;': 'Case terminator',
  '\n': 'Newline: same as ;',
  '&': 'Background: do not wait for the previous command',
};

export function analyze(source, opts = {}) {
  const src = String(source || '').replace(/\r\n/g, '\n');
  if (!src.trim())
    return {
      source: src,
      empty: true,
      tokens: [],
      stages: [],
      flow: null,
      risk: null,
      rewrite: null,
      notes: [],
      stats: null,
    };
  const ctx = createCtx(src);
  const lexTokens = parseSource(ctx, src, 0, 0, null, null, true, '');
  finalizeStages(ctx);
  const risk = scoreAll(ctx);
  const rewrite = opts.skipRewrite ? null : buildRewrite(ctx);
  if (rewrite && !opts.skipRewrite) {
    const again = analyze(rewrite.text, { skipRewrite: true });
    rewrite.risk = again.risk;
  }
  const hasStageWithStages = ctx.stages.length > 0;
  const barIds = new Set();
  const tokens = lexTokens.map((t, idx) => {
    let kind;
    let label = t.raw;
    if (t.type === 'word') kind = ctx.tokenKind.get(t.id) || 'arg';
    else if (t.type === 'op') {
      kind = ctx.tokenKind.get(t.id) || (isRedirectOp(t.value) ? 'redir' : 'op');
      if (t.value === '\n') label = '↵';
    } else if (t.type === 'heredoc') {
      kind = 'heredoc';
      label = `‹heredoc ${t.label}›`;
    } else kind = 'comment';
    let stageId = ctx.tokenStage.get(t.id) || null;
    if (!stageId && hasStageWithStages) {
      for (let k = idx - 1; k >= 0 && !stageId; k--)
        stageId = ctx.tokenStage.get(lexTokens[k].id) || null;
      if (!stageId) stageId = ctx.stages[0].id;
    }
    if (stageId) barIds.add(stageId);
    const hint =
      ctx.tokenHint.get(t.id) ||
      (t.type === 'op' ? OP_HINTS[t.value] : null) ||
      (t.type === 'word' && t.subs.length ? 'Contains a command substitution' : null) ||
      '';
    return {
      id: t.id,
      kind,
      label,
      raw: t.raw,
      start: t.start,
      end: t.end,
      stageId,
      hint,
      hasSub: t.type === 'word' && t.subs.some((s) => !s.arithmetic),
      quote: t.type === 'word' ? t.quote : 'none',
      glob: t.type === 'word' && t.glob,
    };
  });
  const stats = {
    stages: ctx.stages.length,
    pipes: ctx.stages.filter((s) => s.connector === '|' || s.connector === '|&').length,
    logic: ctx.stages.filter((s) => s.connector === '&&' || s.connector === '||').length,
    redirects: ctx.stages.reduce((n, s) => n + s.redirects.length, 0),
    subs: ctx.stages.filter((s) => s.parentId).length,
    wrappers: ctx.stages.reduce(
      (n, s) => n + s.layers.filter((l) => l.role === 'wrapper').length,
      0
    ),
  };
  return {
    source: src,
    empty: false,
    tokens,
    stages: ctx.stages,
    flow: buildFlow(ctx),
    risk,
    rewrite,
    notes: ctx.errors,
    stats,
    barStageIds: [...barIds],
  };
}

/* ═════════════════════════════ 10 · SHARE LINKS ═════════════════════════════ */

export function encodeShare(cmd) {
  const bytes = new TextEncoder().encode(String(cmd));
  let bin = '';
  bytes.forEach((b) => {
    bin += String.fromCharCode(b);
  });
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function decodeShare(param) {
  if (!param) return '';
  if (/^[A-Za-z0-9_-]+$/.test(param)) {
    try {
      const b = param.replace(/-/g, '+').replace(/_/g, '/');
      const padded = b + '==='.slice((b.length + 3) % 4);
      const bin = atob(padded);
      const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
      const text = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
      // eslint-disable-next-line no-control-regex
      if (encodeShare(text) === param && !/[\u0000-\u0008\u000e-\u001f]/.test(text)) return text;
    } catch {
      /* not base64 — fall through to plain text */
    }
  }
  try {
    return decodeURIComponent(param);
  } catch {
    return param;
  }
}
