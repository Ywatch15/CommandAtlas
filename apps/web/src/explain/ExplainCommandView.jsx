import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { analyze, encodeShare, stageHeadline } from './shellParser.js';
import { PRESETS } from './presets.js';
import { resolveCommandAtlasHref } from './atlasLinks.js';
import './ExplainCommandView.css';

const DEFAULT_CMD = PRESETS[1].cmd;
const THEME_KEY = 'commandatlas-theme';

/* ───────────────────────── tiny helpers ───────────────────────── */

async function copyText(text) {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* fall through to legacy path */
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0;pointer-events:none';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

const Icon = ({ name }) => {
  const p = {
    width: 18,
    height: 18,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 2,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    'aria-hidden': true,
    focusable: 'false',
  };
  switch (name) {
    case 'sun':
      return (
        <svg {...p}>
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
        </svg>
      );
    case 'moon':
      return (
        <svg {...p}>
          <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
        </svg>
      );
    case 'copy':
      return (
        <svg {...p}>
          <rect x="9" y="9" width="11" height="11" rx="2" />
          <path d="M5 15V6a2 2 0 0 1 2-2h9" />
        </svg>
      );
    case 'check':
      return (
        <svg {...p}>
          <path d="M20 6 9 17l-5-5" />
        </svg>
      );
    case 'link':
      return (
        <svg {...p}>
          <path d="M10 13a5 5 0 0 0 7.1 0l3-3a5 5 0 0 0-7.1-7.1l-1.7 1.7" />
          <path d="M14 11a5 5 0 0 0-7.1 0l-3 3A5 5 0 0 0 11 21.1l1.7-1.7" />
        </svg>
      );
    case 'x':
      return (
        <svg {...p}>
          <path d="M18 6 6 18M6 6l12 12" />
        </svg>
      );
    case 'shield':
      return (
        <svg {...p}>
          <path d="M12 3 4 6v6c0 5 3.4 8 8 9 4.6-1 8-4 8-9V6z" />
          <path d="m9 12 2 2 4-4" />
        </svg>
      );
    case 'bolt':
      return (
        <svg {...p}>
          <path d="M13 2 4 14h7l-1 8 9-12h-7z" />
        </svg>
      );
    default:
      return null;
  }
};

const CONNECTORS = {
  '|': (n) => ({ cls: 'pipe', text: `PIPE ← stdout of #${n}` }),
  '|&': (n) => ({ cls: 'pipe', text: `PIPE ← stdout+stderr of #${n}` }),
  '&&': (n) => ({ cls: 'and', text: `AND · only if #${n} exits 0` }),
  '||': (n) => ({ cls: 'or', text: `OR · only if #${n} fails` }),
  ';': (n) => ({ cls: 'seq', text: `THEN · always after #${n}` }),
  '&': (n) => ({ cls: 'bg', text: `BG · #${n} went to background` }),
};

const VIA = {
  '$( )': 'inside $( )',
  backticks: 'inside `backticks`',
  'sh -c': 'script run by sh -c',
  subshell: 'inside ( subshell )',
  '<( )': 'process substitution <( )',
  '>( )': 'process substitution >( )',
};

const TOKEN_LABEL = {
  cmd: 'command',
  wrapper: 'wrapper',
  flag: 'flag',
  flagval: 'flag value',
  arg: 'argument',
  assign: 'env var',
  redir: 'redirect',
  redirtarget: 'redirect target',
  op: 'operator',
  paren: 'subshell',
  heredoc: 'heredoc',
  comment: 'comment',
  keyword: 'keyword',
  sub: 'subcommand',
};

/* ───────────────────────── small presentational bits ───────────────────────── */

function Notes({ notes }) {
  if (!notes || !notes.length) return null;
  return (
    <span className="exp-notes">
      {notes.map((n, i) => (
        <span key={i} className={`exp-note exp-note--${n.sev}`}>
          <b>{n.label}</b>
          <span>{n.text}</span>
        </span>
      ))}
    </span>
  );
}

function CorpusBadge({ mini, unmapped }) {
  return (
    <span
      className={`exp-corpus${mini ? ' exp-corpus--mini' : ''}${unmapped ? ' is-unmapped' : ''}`}
      title={
        unmapped
          ? 'Not in the Atlas corpus yet'
          : 'Explained from the offline Atlas Corpus — no standalone docs page for this in the manifest'
      }
    >
      {unmapped ? 'Unmapped' : 'Atlas Corpus'}
    </span>
  );
}

function Item({ item, stageId, focus, onHover, onLeave, onPin }) {
  const hit = focus && focus.tokenId && item.tokenIds.includes(focus.tokenId);
  const first = item.tokenIds[0];
  const keyPin = (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onPin({ stageId, tokenId: first });
    }
  };
  return (
    <li
      className={`exp-item exp-item--${item.kind}${hit ? ' is-hit' : ''}${item.unknown ? ' is-unknown' : ''}${item.risk ? ` has-risk-${item.risk}` : ''}`}
      tabIndex={0}
      onPointerEnter={(e) => onHover(e, { stageId, tokenId: first })}
      onPointerLeave={(e) => onLeave(e, { stageId, tokenId: null })}
      onClick={() => onPin({ stageId, tokenId: first })}
      onKeyDown={keyPin}
      aria-pressed={hit ? 'true' : undefined}
    >
      <span className="exp-lab">
        <code>{item.label}</code>
        {item.bundle ? <em className="exp-from">from {item.bundle}</em> : null}
      </span>
      <span className="exp-desc">
        <span className="exp-desc-text">{item.desc}</span>
        {item.value ? (
          <span className="exp-val">
            <span className="exp-val-eq">value</span>
            <code>{item.value.text}</code>
            {item.value.desc ? <span className="exp-val-desc">{item.value.desc}</span> : null}
            <Notes notes={item.value.notes} />
          </span>
        ) : null}
        <Notes notes={item.notes} />
        <span className="exp-meta">
          {item.risk ? (
            <span className={`exp-flag-risk exp-flag-risk--${item.risk}`}>
              {item.risk === 'high' ? 'DANGER' : 'RISKY'}
            </span>
          ) : null}
          {item.kind === 'flag' || item.kind === 'primary' || item.kind === 'subcommand' ? (
            <CorpusBadge mini unmapped={item.unknown} />
          ) : null}
        </span>
      </span>
    </li>
  );
}

function LayerBlock({ layer, stageId, focus, onHover, onLeave, onPin }) {
  const href = resolveCommandAtlasHref('command', layer.slug);
  const roleLabel =
    layer.role === 'wrapper'
      ? 'WRAPPER'
      : layer.role === 'exec'
        ? '-exec TARGET'
        : layer.kind === 'builtin'
          ? 'BUILTIN'
          : layer.kind === 'keyword'
            ? 'KEYWORD'
            : 'COMMAND';
  const headHit = focus && focus.tokenId === layer.tokenId;
  return (
    <div className={`exp-layer exp-layer--${layer.role}`}>
      <div className="exp-layer-head">
        <button
          type="button"
          className={`exp-layer-name${headHit ? ' is-hit' : ''}`}
          onPointerEnter={(e) => onHover(e, { stageId, tokenId: layer.tokenId })}
          onPointerLeave={(e) => onLeave(e, { stageId, tokenId: null })}
          onClick={() => onPin({ stageId, tokenId: layer.tokenId })}
          title="Highlight this token"
        >
          <code>{layer.typed}</code>
        </button>
        <span className={`exp-tag exp-tag--${layer.role}`}>{roleLabel}</span>
        {layer.sub ? (
          <span className="exp-tag exp-tag--sub">
            {layer.sub}
            {layer.sub2 ? ` ${layer.sub2}` : ''}
          </span>
        ) : null}
        <span className="exp-spacer" />
        {href ? (
          <a
            className="exp-docs"
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`${layer.name} docs in CommandAtlas`}
          >
            Docs <span aria-hidden="true">-&gt;</span>
          </a>
        ) : (
          <CorpusBadge unmapped={!layer.known} />
        )}
      </div>
      <p className="exp-layer-sum">{layer.summary}</p>
      {layer.items.length ? (
        <ul className="exp-items">
          {layer.items.map((it, i) => (
            <Item
              key={i}
              item={it}
              stageId={stageId}
              focus={focus}
              onHover={onHover}
              onLeave={onLeave}
              onPin={onPin}
            />
          ))}
        </ul>
      ) : null}
    </div>
  );
}

function StageCard({ stage, stageMap, focus, related, pinnedStage, onHover, onLeave, onPin }) {
  const prev = stage.prev ? stageMap.get(stage.prev) : null;
  const conn =
    stage.connector && prev && CONNECTORS[stage.connector]
      ? CONNECTORS[stage.connector](prev.num)
      : null;
  const isActive = focus && focus.stageId === stage.id;
  const state =
    !focus || !related
      ? ''
      : isActive
        ? ' is-active'
        : related.has(stage.id)
          ? ' is-related'
          : ' is-dim';
  const last = stage.layers[stage.layers.length - 1];
  const headline =
    stage.kind === 'subshell'
      ? '( subshell )'
      : last
        ? [last.name, last.sub, last.sub2].filter(Boolean).join(' ')
        : stageHeadline(stage);
  const chain = stage.layers.length > 1 ? stage.layers.map((l) => l.name) : null;
  const risk = stage.risk;
  const connHit = focus && focus.tokenId && focus.tokenId === stage.connectorTokId;

  return (
    <article
      id={`exp-stage-${stage.id}`}
      className={`exp-card exp-card--${risk.level}${state}`}
      style={{ '--exp-depth': Math.min(stage.depth, 3) }}
      onPointerEnter={(e) => onHover(e, { stageId: stage.id, tokenId: null })}
      onPointerLeave={(e) => onLeave(e, null)}
      data-depth={stage.depth}
    >
      <header className="exp-card-head">
        <button
          type="button"
          className={`exp-numbtn${pinnedStage ? ' is-pinned' : ''}`}
          aria-pressed={pinnedStage}
          aria-label={`Stage ${stage.num}: ${headline}. Tap to ${pinnedStage ? 'unpin' : 'pin and highlight its tokens'}`}
          onClick={() => onPin({ stageId: stage.id, tokenId: null })}
        >
          {stage.num}
        </button>
        <div className="exp-head-main">
          <div className="exp-headline">
            <code className="exp-hname">{headline}</code>
            {chain ? (
              <span className="exp-deleg" title="Delegation chain">
                {chain.map((n, i) => (
                  <span key={i} className="exp-deleg-part">
                    {i > 0 ? <b aria-hidden="true">-&gt;</b> : null}
                    <span>{n}</span>
                  </span>
                ))}
              </span>
            ) : null}
          </div>
          <div className="exp-badges">
            {conn ? (
              <span className={`exp-pill exp-pill--${conn.cls}${connHit ? ' is-hit' : ''}`}>
                {conn.text}
              </span>
            ) : (
              <span className="exp-pill exp-pill--start">START</span>
            )}
            {stage.via ? (
              <span className="exp-pill exp-pill--via">{VIA[stage.via] || stage.via}</span>
            ) : null}
            {stage.background ? (
              <span className="exp-pill exp-pill--bg">&amp; background</span>
            ) : null}
            {stage.keywords.map((k, i) => (
              <span key={i} className="exp-pill exp-pill--kw">
                {k}
              </span>
            ))}
            <span className={`exp-pill exp-pill--risk exp-pill--risk-${risk.level}`}>
              risk {risk.score}
            </span>
          </div>
        </div>
      </header>

      {stage.kind === 'subshell' ? (
        <p className="exp-layer-sum exp-stage-sum">
          Runs the group in a child shell — <code>cd</code>, <code>export</code> and variable
          changes inside don&apos;t leak out.
        </p>
      ) : null}

      {stage.assignments.length ? (
        <div className="exp-section">
          <h4 className="exp-h4">Env &amp; variables</h4>
          <ul className="exp-items">
            {stage.assignments.map((a, i) => (
              <Item
                key={i}
                stageId={stage.id}
                focus={focus}
                onHover={onHover}
                onLeave={onLeave}
                onPin={onPin}
                item={{
                  kind: 'env',
                  label: `${a.name}${a.op}`,
                  desc: a.desc,
                  tokenIds: a.tokenIds,
                  notes: a.notes,
                  value: { text: a.value || '""', notes: [], desc: null },
                  risk: null,
                }}
              />
            ))}
          </ul>
        </div>
      ) : null}

      {stage.layers.map((l, i) => (
        <LayerBlock
          key={i}
          layer={l}
          stageId={stage.id}
          focus={focus}
          onHover={onHover}
          onLeave={onLeave}
          onPin={onPin}
        />
      ))}

      {stage.redirects.length ? (
        <div className="exp-section">
          <h4 className="exp-h4">Redirects</h4>
          <ul className="exp-items">
            {stage.redirects.map((r, i) => (
              <Item
                key={i}
                stageId={stage.id}
                focus={focus}
                onHover={onHover}
                onLeave={onLeave}
                onPin={onPin}
                item={{
                  kind: 'redir',
                  label: `${r.op}${r.target ? ` ${r.target}` : ''}`,
                  desc: r.desc,
                  tokenIds: r.tokenIds,
                  notes: r.notes,
                  risk: null,
                }}
              />
            ))}
          </ul>
          {stage.redirects
            .filter((r) => r.heredoc)
            .map((r, i) => (
              <div key={i} className="exp-heredoc">
                <div className="exp-heredoc-head">
                  <span className="exp-tag exp-tag--sub">heredoc</span>
                  <code>{r.heredoc.delimiter}</code>
                  <span className="exp-muted">
                    {r.heredoc.quoted
                      ? 'quoted delimiter → body is literal, no $ expansion'
                      : 'unquoted delimiter → $VARS and $(…) expand inside the body'}
                  </span>
                </div>
                <pre className="exp-code exp-code--sm">
                  <code>{r.heredoc.body.replace(/\n$/, '') || '(empty)'}</code>
                </pre>
              </div>
            ))}
        </div>
      ) : null}

      {stage.io ? (
        <dl className="exp-io" aria-label="Standard streams">
          <div>
            <dt>stdin</dt>
            <dd className={`k-${stage.io.stdin.kind}`}>{stage.io.stdin.label}</dd>
          </div>
          <div>
            <dt>stdout</dt>
            <dd className={`k-${stage.io.stdout.kind}`}>
              {stage.io.stdout.label}
              {stage.io.stdout.dup ? ' (dup)' : ''}
            </dd>
          </div>
          <div>
            <dt>stderr</dt>
            <dd className={`k-${stage.io.stderr.kind}`}>
              {stage.io.stderr.label}
              {stage.io.stderr.dup ? ' (2>&1)' : ''}
            </dd>
          </div>
        </dl>
      ) : null}

      {risk.reasons.some((r) => r.score >= 20 || r.bonus) ? (
        <ul className="exp-why">
          {risk.reasons
            .filter((r) => r.score >= 20 || r.bonus)
            .map((r, i) => (
              <li key={i}>
                <b>{r.bonus ? `+${r.bonus}` : r.score}</b> {r.text}
              </li>
            ))}
        </ul>
      ) : null}
    </article>
  );
}

/* ───────────────────────── main view ───────────────────────── */

export default function ExplainCommandView({ initialCommand = '' }) {
  const [command, setCommand] = useState(
    initialCommand && initialCommand.trim() ? initialCommand : DEFAULT_CMD
  );
  const [theme, setTheme] = useState('dark');
  const [hover, setHover] = useState(null);
  const [pin, setPin] = useState(null);
  const [toast, setToast] = useState('');
  const [copied, setCopied] = useState('');
  const toastTimer = useRef(null);
  const copiedTimer = useRef(null);
  const taRef = useRef(null);

  useEffect(() => {
    try {
      const t = window.localStorage.getItem(THEME_KEY);
      if (t === 'light' || t === 'dark') setTheme(t);
    } catch {
      /* storage blocked — stay dark */
    }
    return () => {
      clearTimeout(toastTimer.current);
      clearTimeout(copiedTimer.current);
    };
  }, []);

  const toggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    try {
      window.localStorage.setItem(THEME_KEY, next);
    } catch {
      /* ignore */
    }
  };

  const parsed = useMemo(() => {
    const t0 = typeof performance !== 'undefined' ? performance.now() : 0;
    const a = analyze(command);
    const ms = typeof performance !== 'undefined' ? performance.now() - t0 : 0;
    return { a, ms };
  }, [command]);
  const a = parsed.a;

  const stageMap = useMemo(() => new Map(a.stages.map((s) => [s.id, s])), [a]);
  const barStages = useMemo(() => new Set(a.barStageIds || []), [a]);

  const focus = hover || pin;
  const related = useMemo(() => {
    if (!focus) return null;
    const fs = stageMap.get(focus.stageId);
    if (!fs) return null;
    const set = new Set([fs.id]);
    let p = fs;
    while (p.parentId && stageMap.get(p.parentId)) {
      p = stageMap.get(p.parentId);
      set.add(p.id);
    }
    const walk = (s) =>
      s.children.forEach((cid) => {
        set.add(cid);
        const c = stageMap.get(cid);
        if (c) walk(c);
      });
    walk(fs);
    return set;
  }, [focus, stageMap]);

  const focusBarStage = useMemo(() => {
    if (!focus) return null;
    let s = stageMap.get(focus.stageId);
    while (s && !barStages.has(s.id)) s = s.parentId ? stageMap.get(s.parentId) : null;
    return s ? s.id : null;
  }, [focus, stageMap, barStages]);

  const reduceMotion = () =>
    typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const scrollToStage = useCallback((id) => {
    const el = typeof document !== 'undefined' ? document.getElementById(`exp-stage-${id}`) : null;
    if (el) el.scrollIntoView({ behavior: reduceMotion() ? 'auto' : 'smooth', block: 'nearest' });
  }, []);

  const onHover = useCallback((e, f) => {
    if (e && e.pointerType && e.pointerType !== 'mouse') return;
    setHover(f);
  }, []);
  const onLeave = useCallback((e, f) => {
    if (e && e.pointerType && e.pointerType !== 'mouse') return;
    setHover(f);
  }, []);
  const onPin = useCallback(
    (f) => {
      const same = pin && pin.stageId === f.stageId && pin.tokenId === f.tokenId;
      setPin(same ? null : f);
      if (!same) scrollToStage(f.stageId);
    },
    [pin, scrollToStage]
  );

  const flash = (msg) => {
    setToast(msg);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(''), 2400);
  };
  const doCopy = async (key, text, msg) => {
    const ok = await copyText(text);
    if (ok) {
      setCopied(key);
      clearTimeout(copiedTimer.current);
      copiedTimer.current = setTimeout(() => setCopied(''), 1800);
      flash(msg);
    } else flash('Clipboard blocked — select the text and copy manually');
  };

  const share = async () => {
    let full = '';
    try {
      const url = new URL(window.location.href);
      url.searchParams.set('cmd', encodeShare(command));
      full = url.toString();
      try {
        window.history.replaceState(null, '', full);
      } catch {
        /* sandboxed frame */
      }
    } catch {
      full = `?cmd=${encodeShare(command)}`;
    }
    await doCopy('share', full, 'Share link copied — drop it in Slack or your PR');
  };

  const loadCommand = (cmd) => {
    setCommand(cmd);
    setPin(null);
    setHover(null);
  };

  const rows = Math.min(8, Math.max(3, command.split('\n').length + (command.length > 90 ? 1 : 0)));
  const activePreset = PRESETS.find((p) => p.cmd === command);
  const risk = a.risk;

  return (
    <div className="exp-root" data-theme={theme}>
      <div className="exp-glow" aria-hidden="true" />
      <div className="exp-shell">
        {/* ───────── header ───────── */}
        <header className="exp-header">
          <div className="exp-brand">
            <span className="exp-logo" aria-hidden="true">
              ▲
            </span>
            <span className="exp-crumb">CommandAtlas</span>
            <span className="exp-crumb-sep">/</span>
            <span className="exp-crumb exp-crumb--here">explain</span>
          </div>
          <div className="exp-header-right">
            <span
              className="exp-offline"
              title="Everything runs in your browser. Nothing you paste leaves this tab."
            >
              <Icon name="shield" /> 100% offline
            </span>
            <button
              type="button"
              className="exp-iconbtn"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
              title="Toggle theme"
            >
              <Icon name={theme === 'dark' ? 'sun' : 'moon'} />
            </button>
          </div>
        </header>

        <section className="exp-hero">
          <h1 className="exp-title">
            Explain Command <span className="exp-version">2.0</span>
          </h1>
          <p className="exp-sub">
            Paste a one-liner. We rip it apart token by token, score the blast radius, and hand you
            a safer version. No cloud, no cap.
          </p>
        </section>

        {/* ───────── input ───────── */}
        <section className="exp-panel exp-input" aria-label="Command input">
          <label htmlFor="exp-cmd" className="exp-label">
            <span>Drop your command</span>
            <span className="exp-muted exp-label-meta">
              {a.empty
                ? 'waiting…'
                : `parsed in ${parsed.ms < 1 ? '<1' : parsed.ms.toFixed(1)}ms · ${a.stats.stages} stage${a.stats.stages === 1 ? '' : 's'}`}
            </span>
          </label>
          <div className="exp-term">
            <span className="exp-term-prompt" aria-hidden="true">
              $
            </span>
            <textarea
              id="exp-cmd"
              ref={taRef}
              className="exp-textarea"
              value={command}
              rows={rows}
              spellCheck={false}
              autoCapitalize="off"
              autoCorrect="off"
              autoComplete="off"
              placeholder={'tar -xzvf backup.tgz && rm -rf ./old'}
              onChange={(e) => {
                setCommand(e.target.value);
                setPin(null);
              }}
            />
          </div>
          <div className="exp-actions">
            <button
              type="button"
              className="exp-btn exp-btn--primary"
              onClick={share}
              disabled={a.empty}
            >
              <Icon name={copied === 'share' ? 'check' : 'link'} />{' '}
              {copied === 'share' ? 'Link copied' : 'Quick share'}
            </button>
            <button
              type="button"
              className="exp-btn"
              onClick={() => doCopy('cmd', command, 'Command copied')}
              disabled={a.empty}
            >
              <Icon name={copied === 'cmd' ? 'check' : 'copy'} />{' '}
              {copied === 'cmd' ? 'Copied' : 'Copy command'}
            </button>
            <button
              type="button"
              className="exp-btn exp-btn--ghost"
              onClick={() => {
                loadCommand('');
                taRef.current && taRef.current.focus();
              }}
              disabled={a.empty}
            >
              <Icon name="x" /> Clear
            </button>
          </div>

          <div className="exp-presets-wrap">
            <div className="exp-presets-label">Try a spicy one</div>
            <div className="exp-presets" role="group" aria-label="Example commands">
              {PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  className={`exp-chip${activePreset && activePreset.id === p.id ? ' is-on' : ''}`}
                  onClick={() => loadCommand(p.cmd)}
                  title={p.hint}
                  aria-pressed={!!(activePreset && activePreset.id === p.id)}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>
        </section>

        {a.empty ? (
          <section className="exp-empty">
            <div className="exp-empty-art" aria-hidden="true">
              $ _
            </div>
            <h2>Nothing to dissect yet</h2>
            <p>
              Paste a command above or tap a preset. Pipes, redirects, heredocs, subshells,
              sudo/xargs chains — all fair game.
            </p>
          </section>
        ) : (
          <>
            {/* ───────── blast radius ───────── */}
            <section
              className={`exp-panel exp-risk exp-risk--${risk.level}`}
              aria-label="Blast radius"
            >
              <div className="exp-risk-top">
                <div>
                  <div className="exp-eyebrow">Blast radius</div>
                  <span className={`exp-lvl exp-lvl--${risk.level}`} role="status">
                    <span className="exp-lvl-dot" aria-hidden="true" />
                    {risk.label}
                  </span>
                </div>
                <div className="exp-score" aria-label={`Risk score ${risk.score} out of 100`}>
                  <b>{risk.score}</b>
                  <span>/100</span>
                </div>
              </div>
              <div
                className="exp-meter"
                role="meter"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={risk.score}
                aria-label="Risk score"
              >
                <i className="exp-meter-fill" style={{ width: `${Math.max(2, risk.score)}%` }} />
                <i className="exp-meter-tick" style={{ left: '30%' }} />
                <i className="exp-meter-tick" style={{ left: '70%' }} />
                <i className="exp-meter-knob" style={{ left: `${risk.score}%` }} />
              </div>
              <div className="exp-meter-scale" aria-hidden="true">
                <span>SAFE</span>
                <span>CAUTION</span>
                <span>COOKED</span>
              </div>
              {risk.primary ? (
                <p className="exp-reason">
                  <span className="exp-reason-k">Why</span>
                  {risk.primary.text}
                </p>
              ) : null}
              <p className="exp-blurb">{risk.blurb}</p>
              {risk.reasons.length > 1 ? (
                <ul className="exp-reasons">
                  {risk.reasons.slice(1, 6).map((r, i) => (
                    <li key={i}>
                      <button
                        type="button"
                        className="exp-reason-btn"
                        onClick={() => r.stageId && onPin({ stageId: r.stageId, tokenId: null })}
                      >
                        <b>{r.score}</b>
                        <span>{r.text}</span>
                        {r.stageId && stageMap.get(r.stageId) ? (
                          <em>#{stageMap.get(r.stageId).num}</em>
                        ) : null}
                      </button>
                    </li>
                  ))}
                </ul>
              ) : null}

              {a.rewrite ? (
                <div className="exp-safer">
                  <div className="exp-safer-head">
                    <span className="exp-eyebrow">Safer rewrite</span>
                    {a.rewrite.risk ? (
                      <span className="exp-drop" title="Risk score before → after">
                        {risk.score} <i aria-hidden="true">→</i>{' '}
                        <b className={`k-${a.rewrite.risk.level}`}>{a.rewrite.risk.score}</b>
                      </span>
                    ) : null}
                  </div>
                  <ul className="exp-changes">
                    {a.rewrite.changes.map((c, i) => (
                      <li key={i}>
                        <code className="exp-from-code">{c.from}</code>
                        <span aria-hidden="true">→</span>
                        <code className="exp-to-code">{c.to}</code>
                        <span className="exp-why-line">{c.why}</span>
                      </li>
                    ))}
                  </ul>
                  <pre className="exp-code exp-code--lime" tabIndex={0}>
                    <code>{a.rewrite.text}</code>
                  </pre>
                  <div className="exp-actions">
                    <button
                      type="button"
                      className="exp-btn exp-btn--primary"
                      onClick={() => doCopy('safer', a.rewrite.text, 'Safer rewrite copied')}
                    >
                      <Icon name={copied === 'safer' ? 'check' : 'copy'} />{' '}
                      {copied === 'safer' ? 'Copied safer rewrite' : 'Copy Safer Rewrite'}
                    </button>
                    <button
                      type="button"
                      className="exp-btn"
                      onClick={() => loadCommand(a.rewrite.text)}
                    >
                      <Icon name="bolt" /> Explain the safer one
                    </button>
                  </div>
                </div>
              ) : risk.score >= 70 ? (
                <p className="exp-nosafer">
                  No safe auto-rewrite for this one. Dry-run it with <code>echo</code>, or test in a
                  throwaway container/VM first.
                </p>
              ) : null}
            </section>

            {/* ───────── parser notes ───────── */}
            {a.notes.length ? (
              <ul className="exp-parse-notes" aria-label="Parser notes">
                {a.notes.map((n, i) => (
                  <li key={i}>
                    <b>Heads up</b> {n.msg}
                  </li>
                ))}
              </ul>
            ) : null}

            {/* ───────── token bar ───────── */}
            <section className="exp-panel" aria-label="Interactive token bar">
              <div className="exp-sec-head">
                <h2 className="exp-h2">Token bar</h2>
                <span className="exp-muted">
                  hover or tap a token — its card lights up, the rest dims
                </span>
              </div>
              <div className="exp-tokbar" role="group" aria-label="Command tokens">
                {a.tokens.map((t) => {
                  const hot = focus && focus.tokenId === t.id;
                  const linked = focusBarStage && t.stageId === focusBarStage;
                  const pinned = pin && pin.tokenId === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      className={`exp-tok exp-tok--${t.kind}${t.hasSub ? ' has-sub' : ''}${hot ? ' is-hot' : ''}${linked ? ' is-linked' : ''}${focus && !linked ? ' is-dim' : ''}${pinned ? ' is-pinned' : ''}${t.kind === 'comment' ? ' is-static' : ''}`}
                      aria-pressed={!!pinned}
                      title={`${TOKEN_LABEL[t.kind] || t.kind}${t.hint ? ` — ${t.hint}` : ''}`}
                      onPointerEnter={(e) => onHover(e, { stageId: t.stageId, tokenId: t.id })}
                      onPointerLeave={(e) => onLeave(e, null)}
                      onFocus={(e) => {
                        if (e.target.matches && e.target.matches(':focus-visible'))
                          setHover({ stageId: t.stageId, tokenId: t.id });
                      }}
                      onBlur={() => setHover(null)}
                      onClick={() => t.stageId && onPin({ stageId: t.stageId, tokenId: t.id })}
                    >
                      <span className="exp-tok-label">{t.label}</span>
                      <span className="exp-tok-kind">{TOKEN_LABEL[t.kind] || t.kind}</span>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* ───────── data-flow strip ───────── */}
            {a.flow ? (
              <section className="exp-panel" aria-label="Data flow">
                <div className="exp-sec-head">
                  <h2 className="exp-h2">Data flow</h2>
                  <span className="exp-muted">
                    {a.stats.pipes} pipe{a.stats.pipes === 1 ? '' : 's'} · {a.stats.logic} logic ·{' '}
                    {a.stats.redirects} redirect{a.stats.redirects === 1 ? '' : 's'}
                    {a.stats.subs ? ` · ${a.stats.subs} nested` : ''}
                  </span>
                </div>
                <div
                  className="exp-flow"
                  tabIndex={0}
                  role="group"
                  aria-label="Pipeline diagram, scrolls horizontally"
                >
                  <div className="exp-flow-track">
                    <div className="exp-fnode exp-fnode--io">
                      <b>{a.flow.source.label}</b>
                      <small>{a.flow.source.sub}</small>
                    </div>
                    <span className="exp-edge exp-edge--data">
                      <i>feeds</i>
                    </span>
                    {a.flow.nodes.map((n, i) => {
                      const edge = i > 0 ? a.flow.edges[i - 1] : null;
                      const st = stageMap.get(n.stageId);
                      const act = focus && related && related.has(n.stageId);
                      const dim = focus && related && !related.has(n.stageId);
                      return (
                        <span key={n.stageId} className="exp-flow-pair">
                          {edge ? (
                            <span className={`exp-edge exp-edge--${edge.kind}`}>
                              <i>{edge.label}</i>
                            </span>
                          ) : null}
                          <button
                            type="button"
                            className={`exp-fnode exp-fnode--stage exp-fnode--${st ? st.risk.level : 'safe'}${act ? ' is-active' : ''}${dim ? ' is-dim' : ''}`}
                            onPointerEnter={(e) =>
                              onHover(e, { stageId: n.stageId, tokenId: null })
                            }
                            onPointerLeave={(e) => onLeave(e, null)}
                            onClick={() => onPin({ stageId: n.stageId, tokenId: null })}
                            aria-label={`Stage ${n.num}: ${n.label}`}
                          >
                            <span className="exp-fnum">{n.num}</span>
                            <b>{n.label}</b>
                            {n.sub ? <small>{n.sub}</small> : null}
                          </button>
                        </span>
                      );
                    })}
                    <span className="exp-edge exp-edge--data">
                      <i>emits</i>
                    </span>
                    <div className="exp-fnode exp-fnode--io exp-fnode--sink">
                      <b>stdout · stderr</b>
                      <small>
                        out → {a.flow.sink.out} · err → {a.flow.sink.err}
                      </small>
                    </div>
                  </div>
                </div>
              </section>
            ) : null}

            {/* ───────── stage cards ───────── */}
            <section aria-label="Stage breakdown" className="exp-stages">
              <div className="exp-sec-head exp-sec-head--pad">
                <h2 className="exp-h2">Stage cards</h2>
                <span className="exp-muted">
                  {a.stages.length} stage{a.stages.length === 1 ? '' : 's'} · {a.stats.wrappers}{' '}
                  wrapper{a.stats.wrappers === 1 ? '' : 's'}
                </span>
              </div>
              <div className="exp-cards">
                {a.stages.map((s) => (
                  <StageCard
                    key={s.id}
                    stage={s}
                    stageMap={stageMap}
                    focus={focus}
                    related={related}
                    pinnedStage={!!(pin && pin.stageId === s.id && !pin.tokenId)}
                    onHover={onHover}
                    onLeave={onLeave}
                    onPin={onPin}
                  />
                ))}
              </div>
            </section>
          </>
        )}

        <footer className="exp-footer">
          <span>
            Heuristic engine, not a security audit. Always read before you run — especially as root.
          </span>
          <span className="exp-muted">CommandAtlas · Explain Command 2.0</span>
        </footer>
      </div>

      <div className={`exp-toast${toast ? ' is-on' : ''}`} role="status" aria-live="polite">
        {toast}
      </div>
    </div>
  );
}
