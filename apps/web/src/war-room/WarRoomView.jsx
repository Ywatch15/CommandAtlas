'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import './WarRoomView.css';
import { SCENARIOS, getScenario } from './scenarios';
import {
  RANKS,
  HINT_COSTS,
  STEPS,
  complete,
  computeResult,
  createGame,
  execute,
  fmtDuration,
  getHints,
  getIntro,
  getMetrics,
  revealHint,
} from './terminalEngine';

const STORAGE_KEY = 'commandatlas_warroom_v1';
const EMPTY_STORE = { best: {}, solved: [], ranks: [], theme: null };

/* ------------------------------------------------------------------ */
/* storage (SSR-safe: only touched inside effects / event handlers)    */
/* ------------------------------------------------------------------ */

function loadStore() {
  try {
    if (typeof window === 'undefined') return EMPTY_STORE;
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return EMPTY_STORE;
    const p = JSON.parse(raw);
    return {
      best: p && typeof p.best === 'object' && p.best ? p.best : {},
      solved: Array.isArray(p && p.solved) ? p.solved : [],
      ranks: Array.isArray(p && p.ranks) ? p.ranks : [],
      theme: p && (p.theme === 'light' || p.theme === 'dark') ? p.theme : null,
    };
  } catch {
    return EMPTY_STORE;
  }
}

function saveStore(store) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch {
    /* storage unavailable (private mode / quota) — game still works */
  }
}

/* ------------------------------------------------------------------ */
/* small helpers                                                       */
/* ------------------------------------------------------------------ */

function fmtP99(v) {
  if (v === null || v === undefined) return '—';
  if (v >= 1000) return (v / 1000).toFixed(1) + 's';
  return Math.round(v) + 'ms';
}

function clampPct(v) {
  return Math.max(0, Math.min(100, v));
}

function barClass(v) {
  if (v >= 90) return 'wr-bar wr-bar--hot';
  if (v >= 75) return 'wr-bar wr-bar--warn';
  return 'wr-bar';
}

function shortCwd(game) {
  if (game.cwd === game.home) return '~';
  if (game.cwd.startsWith(game.home + '/')) return '~' + game.cwd.slice(game.home.length);
  return game.cwd;
}

function scoreText(sc, result, origin) {
  return [
    '🚨 CommandAtlas War-Room — ' + sc.title + ' (' + sc.severity + ')',
    'Rank: ' +
      result.rankLabel +
      ' · Resolved in ' +
      fmtDuration(result.timeMs) +
      ' · ' +
      result.commands +
      ' commands · Score ' +
      result.score,
    'Root cause: ' + sc.postmortem.rootCause,
    origin + '/war-room',
  ].join('\n');
}

/* ------------------------------------------------------------------ */
/* postmortem card                                                     */
/* ------------------------------------------------------------------ */

function PostmortemCard({ sc, result, cardRef, dateLabel, newBest }) {
  const rankClass =
    result.rank === 'S+' ? '' : result.rank === 'A' ? ' wr-card__rank--A' : ' wr-card__rank--B';
  return (
    <div className="wr-card" ref={cardRef}>
      <div className="wr-card__top">
        <span>CommandAtlas · Incident War-Room</span>
        <span className="wr-card__resolved">RESOLVED</span>
      </div>
      <div className="wr-card__sev">{sc.severity} POSTMORTEM</div>
      <h3 className="wr-card__name">{sc.title}</h3>

      <div className="wr-card__rankrow">
        <div className={'wr-card__rank' + rankClass}>{result.rank}</div>
        <div className="wr-card__ranklabel">
          <b>{result.rankLabel.replace(/^S\+ |^A |^B /, '')}</b>
          <span>
            Score {result.score}
            {newBest ? ' · new personal best' : ''}
          </span>
        </div>
      </div>

      <div className="wr-card__stats">
        <div className="wr-card__stat">
          <span>Time to resolve</span>
          <b>{fmtDuration(result.timeMs)}</b>
        </div>
        <div className="wr-card__stat">
          <span>Commands run</span>
          <b>{result.commands}</b>
        </div>
        <div className="wr-card__stat">
          <span>Hints used</span>
          <b>{result.hintsUsed}</b>
        </div>
        <div className="wr-card__stat">
          <span>Penalties</span>
          <b>{result.penalty ? '−' + result.penalty : '0'}</b>
        </div>
      </div>

      <div className="wr-card__sec">
        <h4>Root cause</h4>
        <p>{sc.postmortem.rootCause}</p>
      </div>
      <div className="wr-card__sec">
        <h4>Winning fix</h4>
        <p>{sc.postmortem.fix}</p>
      </div>

      <div className="wr-card__foot">
        <span>{dateLabel}</span>
        <span>commandatlas · /war-room</span>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* HUD                                                                 */
/* ------------------------------------------------------------------ */

function Hud({ sc, game, elapsed, best, previewScore }) {
  const m = getMetrics(game);
  const t = game.solved ? game.resolvedMs : elapsed;
  const sla = sc.slaSeconds * 1000 - t;
  const wobble = (seed, amp) => (game.solved ? 0 : Math.sin(elapsed / 1100 + seed) * amp);
  const errRate = Math.max(0, m.errorRate * (1 + wobble(1, 0.03)));
  const cpu = clampPct(m.cpu + wobble(2, 1.5));
  const ram = clampPct(m.ram + wobble(3, 1));
  const disk = clampPct(m.disk);
  const p99 = m.p99 === null ? null : m.p99 * (1 + wobble(4, 0.04));
  const errTone = errRate > 5 ? 'danger' : errRate > 1 ? 'warn' : 'ok';
  const p99Tone = p99 === null ? 'danger' : p99 > 1000 ? 'danger' : p99 > 400 ? 'warn' : 'ok';
  const current = STEPS.find((s) => !game.progress[s.key]);

  return (
    <aside className="wr-col" aria-label="Live incident HUD">
      <section className="wr-panel">
        <div className="wr-hud__head">
          <span className={'wr-sev' + (game.solved ? ' wr-sev--ok' : '')}>
            {game.solved ? 'RESOLVED' : sc.severity}
          </span>
          <span className="wr-pill">INC-{4400 + sc.number}</span>
        </div>
        <h2 className="wr-hud__title">{sc.title}</h2>
        <p className="wr-hud__host">
          {game.user}@{game.host}
        </p>

        <div className="wr-clock">
          <div className="wr-stat">
            <span className="wr-stat__label">Elapsed</span>
            <span className="wr-stat__value" aria-live="off">
              {fmtDuration(t)}
            </span>
          </div>
          <div className="wr-stat">
            <span className="wr-stat__label">{sla >= 0 ? 'SLA breach in' : 'SLA breached'}</span>
            <span
              className={
                'wr-stat__value ' +
                (game.solved
                  ? 'wr-stat__value--ok'
                  : sla < 0
                    ? 'wr-stat__value--danger'
                    : sla < 60000
                      ? 'wr-stat__value--warn'
                      : '')
              }
            >
              {sla >= 0 ? fmtDuration(sla) : '+' + fmtDuration(-sla)}
            </span>
          </div>
        </div>

        <div className="wr-metrics">
          <div className="wr-stat">
            <span className="wr-stat__label">Error rate</span>
            <span className={'wr-stat__value wr-stat__value--' + errTone}>
              {errRate.toFixed(1)}%
            </span>
          </div>
          <div className="wr-stat">
            <span className="wr-stat__label">P99 latency</span>
            <span className={'wr-stat__value wr-stat__value--' + p99Tone}>{fmtP99(p99)}</span>
          </div>
        </div>

        <div className="wr-bars">
          {[
            ['CPU', cpu],
            ['RAM', ram],
            ['Disk', disk],
          ].map(([label, v]) => (
            <div key={label}>
              <div className="wr-bar__row">
                <span>{label}</span>
                <b>{Math.round(v)}%</b>
              </div>
              <div
                className={barClass(v)}
                role="progressbar"
                aria-label={label}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(v)}
              >
                <i style={{ '--w': v + '%' }} />
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="wr-panel">
        <h3 className="wr-panel__title">
          <span>Objectives</span>
          <span>{game.solved ? 'score ' + game.result.score : '~' + previewScore + ' pts'}</span>
        </h3>
        <ol className="wr-steps" aria-label="Objective tracker">
          {STEPS.map((s, i) => {
            const done = game.progress[s.key];
            const isCurrent = !done && current && current.key === s.key;
            return (
              <li key={s.key} style={{ display: 'contents' }}>
                <span
                  className={
                    'wr-step' + (done ? ' wr-step--done' : isCurrent ? ' wr-step--current' : '')
                  }
                >
                  {i + 1}. {s.label}
                  {done ? ' ✓' : ''}
                </span>
                {i < STEPS.length - 1 ? (
                  <span className="wr-step__arrow" aria-hidden="true">
                    →
                  </span>
                ) : null}
              </li>
            );
          })}
        </ol>
        <ul className="wr-obj">
          {sc.objectives.map((o, i) => {
            const done = game.progress[o.key];
            const isCurrent = !done && current && current.key === o.key;
            return (
              <li key={o.key} className={done ? 'is-done' : isCurrent ? 'is-current' : ''}>
                <span className="wr-obj__mark">{done ? '✓' : i + 1}</span>
                <span>
                  <strong>{o.label}</strong>
                  {o.desc}
                </span>
              </li>
            );
          })}
        </ul>
        {best ? (
          <p className="wr-muted" style={{ marginTop: 12, marginBottom: 0 }}>
            Personal best: {fmtDuration(best.timeMs)} · {best.rank}
          </p>
        ) : null}
      </section>
    </aside>
  );
}

/* ------------------------------------------------------------------ */
/* Runbook & hints drawer                                              */
/* ------------------------------------------------------------------ */

function Drawer({ sc, game, open, onToggle, onHint }) {
  const hints = getHints(game);
  const next = game.hintsUsed;
  return (
    <aside
      className={'wr-col wr-drawer' + (open ? ' wr-drawer--open' : '')}
      aria-label="Runbook and hints"
    >
      <button type="button" className="wr-drawer__toggle" onClick={onToggle} aria-expanded={open}>
        <span>Runbook &amp; Hints</span>
        <span aria-hidden="true">{open ? '−' : '+'}</span>
      </button>
      <div className="wr-drawer__body">
        <section className="wr-panel">
          <h3 className="wr-panel__title">
            <span>Hints</span>
            <span>−{HINT_COSTS.slice(0, game.hintsUsed).reduce((a, b) => a + b, 0)} pts</span>
          </h3>
          {hints.length ? (
            <ul className="wr-hints">
              {hints.map((h, i) => (
                <li key={i} className="wr-hint">
                  <b>
                    Tier {i + 1} · −{HINT_COSTS[i]}
                  </b>
                  {h}
                </li>
              ))}
            </ul>
          ) : (
            <p className="wr-muted">
              No hints used yet. Every tier costs score — S+ needs a clean run.
            </p>
          )}
          <button
            type="button"
            className="wr-btn wr-btn--small"
            disabled={next >= 3 || game.solved}
            onClick={onHint}
            style={{ width: '100%' }}
          >
            {next >= 3
              ? 'All hints revealed'
              : 'Reveal hint ' + (next + 1) + ' (−' + HINT_COSTS[next] + ' pts)'}
          </button>
        </section>

        <section className="wr-panel">
          <h3 className="wr-panel__title">
            <span>Runbook links</span>
          </h3>
          <p className="wr-sublabel" style={{ marginTop: 0 }}>
            Error pages
          </p>
          <ul className="wr-links">
            {sc.links.errors.map((l) => (
              <li key={l.slug}>
                <a href={'/error/' + l.slug} target="_blank" rel="noopener noreferrer">
                  <span>{l.label}</span>
                  <small>/error/{l.slug}</small>
                </a>
              </li>
            ))}
          </ul>
          <p className="wr-sublabel">Command pages</p>
          <ul className="wr-links">
            {sc.links.commands.map((l) => (
              <li key={l.slug}>
                <a href={'/command/' + l.slug} target="_blank" rel="noopener noreferrer">
                  <span>{l.label}</span>
                  <small>/command/{l.slug}</small>
                </a>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </aside>
  );
}

/* ------------------------------------------------------------------ */
/* Terminal                                                            */
/* ------------------------------------------------------------------ */

const KEYS = [
  '|',
  '&&',
  '>',
  '-',
  '--',
  '/',
  '~',
  '.',
  ':',
  '*',
  '=',
  '0',
  '1',
  '2',
  '3',
  '4',
  '5',
  '6',
  '7',
  '8',
  '9',
];

function Terminal({
  sc,
  game,
  lines,
  input,
  setInput,
  onRun,
  onClear,
  onKeyDown,
  inputRef,
  outRef,
  palette,
  setPalette,
  palTab,
  setPalTab,
}) {
  const prompt = (
    <span className="wr-prompt" aria-hidden="true">
      <span className="wr-prompt__host">
        {game.user}@{game.host}:
      </span>
      {shortCwd(game)}$
    </span>
  );

  const appendWord = (w) => setInput((v) => (v && !v.endsWith(' ') ? v + ' ' : v) + w + ' ');
  const appendRaw = (k) => setInput((v) => v + k);

  return (
    <section
      className="wr-term"
      aria-label="Interactive terminal"
      onClick={(e) => {
        if (e.target === e.currentTarget || e.target === outRef.current)
          inputRef.current && inputRef.current.focus();
      }}
    >
      <div className="wr-term__bar">
        <span className="wr-term__dots" aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
        <span className="wr-term__name">
          {game.user}@{game.host} — war-room shell
        </span>
      </div>

      <div
        className="wr-term__out"
        ref={outRef}
        role="log"
        aria-live="polite"
        aria-label="Terminal output"
        tabIndex={0}
      >
        {lines.map((l, i) =>
          l.kind === 'cmd' ? (
            <div key={i} className="wr-line wr-line--cmd">
              <span className="wr-line__prompt">{l.prompt} </span>
              {l.text}
            </div>
          ) : (
            <div key={i} className={'wr-line wr-line--' + l.kind}>
              {l.text}
            </div>
          )
        )}
      </div>

      {palette ? (
        <div className="wr-pal" aria-label="Quick tokens and command palette">
          <div className="wr-pal__tabs">
            <button
              type="button"
              className={'wr-btn wr-btn--small' + (palTab === 'cmds' ? ' wr-btn--on' : '')}
              onClick={() => setPalTab('cmds')}
            >
              Commands
            </button>
            <button
              type="button"
              className={'wr-btn wr-btn--small' + (palTab === 'tokens' ? ' wr-btn--on' : '')}
              onClick={() => setPalTab('tokens')}
            >
              Tokens
            </button>
          </div>
          {palTab === 'cmds' ? (
            <div className="wr-chips">
              {sc.palette.commands.map((c) => (
                <button
                  key={c}
                  type="button"
                  className="wr-chip wr-chip--cmd"
                  onClick={() => setInput(c)}
                >
                  {c}
                </button>
              ))}
            </div>
          ) : (
            <>
              <div className="wr-chips">
                {sc.palette.tokens.map((t) => (
                  <button key={t} type="button" className="wr-chip" onClick={() => appendWord(t)}>
                    {t}
                  </button>
                ))}
              </div>
              <p className="wr-pal__label">Keys</p>
              <div className="wr-chips">
                {KEYS.map((k) => (
                  <button
                    key={k}
                    type="button"
                    className="wr-chip wr-chip--key"
                    onClick={() => appendRaw(k)}
                  >
                    {k}
                  </button>
                ))}
                <button
                  type="button"
                  className="wr-chip wr-chip--key"
                  onClick={() => appendRaw(' ')}
                  aria-label="space"
                >
                  ␣
                </button>
                <button
                  type="button"
                  className="wr-chip wr-chip--key"
                  onClick={() => setInput((v) => v.slice(0, -1))}
                  aria-label="backspace"
                >
                  ⌫
                </button>
              </div>
            </>
          )}
        </div>
      ) : null}

      <form
        className="wr-term__in"
        onSubmit={(e) => {
          e.preventDefault();
          onRun(input);
        }}
      >
        {prompt}
        <input
          ref={inputRef}
          className="wr-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={onKeyDown}
          aria-label="Terminal command input"
          autoCapitalize="off"
          autoCorrect="off"
          autoComplete="off"
          spellCheck={false}
          enterKeyHint="go"
          inputMode={palette ? 'none' : 'text'}
          placeholder={game.solved ? 'incident resolved' : 'type a command…'}
          disabled={game.solved}
        />
      </form>

      <div className="wr-term__tools">
        <button
          type="button"
          className="wr-btn wr-btn--primary wr-btn--small"
          onClick={() => onRun(input)}
          disabled={game.solved}
        >
          ↵ Run
        </button>
        <button
          type="button"
          className={'wr-btn wr-btn--small' + (palette ? ' wr-btn--on' : '')}
          onClick={() => setPalette(!palette)}
          aria-pressed={palette}
        >
          ⌨ Quick tokens
        </button>
        <span className="wr-term__spacer" />
        <button type="button" className="wr-btn wr-btn--small" onClick={onClear}>
          Clear
        </button>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Game                                                                */
/* ------------------------------------------------------------------ */

function Game({ scenarioId, store, onRecord, onNext, onReplay }) {
  const sc = useMemo(() => getScenario(scenarioId), [scenarioId]);
  const [boot] = useState(() => {
    const g = createGame(scenarioId);
    return { g, lines: getIntro(g) };
  });
  const [game, setGame] = useState(boot.g);
  const [lines, setLines] = useState(boot.lines);
  const [input, setInput] = useState('');
  const [histIdx, setHistIdx] = useState(-1);
  const [elapsed, setElapsed] = useState(0);
  const [palette, setPalette] = useState(false);
  const [palTab, setPalTab] = useState('cmds');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [showCard, setShowCard] = useState(false);
  const [meta, setMeta] = useState({ newBest: false, dateLabel: '', newRank: false });
  const [toast, setToast] = useState('');
  const [busy, setBusy] = useState(false);

  const startRef = useRef(0);
  const solvedRef = useRef(false);
  const inputRef = useRef(null);
  const outRef = useRef(null);
  const cardRef = useRef(null);

  useEffect(() => {
    startRef.current = Date.now();
    const id = setInterval(() => {
      if (!solvedRef.current) setElapsed(Date.now() - startRef.current);
    }, 250);
    if (window.matchMedia && window.matchMedia('(pointer: fine)').matches && inputRef.current)
      inputRef.current.focus();
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    const el = outRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [lines]);

  useEffect(() => {
    if (!showCard) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') setShowCard(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [showCard]);

  const run = (text) => {
    if (game.solved) return;
    const trimmed = text.trim();
    if (!trimmed) {
      setLines((l) => [
        ...l,
        { kind: 'cmd', prompt: game.user + '@' + game.host + ':' + shortCwd(game) + '$', text: '' },
      ]);
      return;
    }
    const el = Date.now() - startRef.current;
    const r = execute(game, trimmed, el);
    const promptStr = game.user + '@' + game.host + ':' + shortCwd(game) + '$';
    setGame(r.state);
    setLines((prev) => {
      const base = r.clear ? [] : prev;
      return [...base, { kind: 'cmd', prompt: promptStr, text: trimmed }, ...r.lines].slice(-700);
    });
    setInput('');
    setHistIdx(-1);
    if (r.completed) {
      solvedRef.current = true;
      setElapsed(r.state.resolvedMs);
      const info = onRecord(scenarioId, r.state.result);
      setMeta({
        ...info,
        dateLabel: new Date().toLocaleDateString(undefined, {
          year: 'numeric',
          month: 'short',
          day: 'numeric',
        }),
      });
      setTimeout(() => setShowCard(true), 900);
    }
  };

  const onKeyDown = (e) => {
    const hist = game.cmdLog;
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (!hist.length) return;
      const idx = histIdx === -1 ? hist.length - 1 : Math.max(0, histIdx - 1);
      setHistIdx(idx);
      setInput(hist[idx]);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (histIdx === -1) return;
      const idx = histIdx + 1;
      if (idx >= hist.length) {
        setHistIdx(-1);
        setInput('');
      } else {
        setHistIdx(idx);
        setInput(hist[idx]);
      }
    } else if (e.key === 'Tab') {
      e.preventDefault();
      const r = complete(game, input);
      if (r.value !== input) setInput(r.value);
      if (r.options.length > 1)
        setLines((l) => [...l, { kind: 'sys', text: r.options.join('  ') }]);
    } else if (e.key === 'l' && e.ctrlKey) {
      e.preventDefault();
      setLines([]);
    } else if (e.key === 'c' && e.ctrlKey) {
      e.preventDefault();
      setLines((l) => [
        ...l,
        {
          kind: 'cmd',
          prompt: game.user + '@' + game.host + ':' + shortCwd(game) + '$',
          text: input + '^C',
        },
      ]);
      setInput('');
    }
  };

  const revealNextHint = () => {
    const r = revealHint(game);
    if (!r.hint) return;
    setGame(r.state);
    setLines((l) => [
      ...l,
      { kind: 'warn', text: '💡 Hint ' + r.state.hintsUsed + ' (−' + r.cost + ' pts): ' + r.hint },
    ]);
    setDrawerOpen(true);
  };

  const downloadPng = async () => {
    if (!cardRef.current || busy) return;
    setBusy(true);
    try {
      const { domToPng } = await import('modern-screenshot');
      const dataUrl = await domToPng(cardRef.current, { scale: 2, backgroundColor: '#0c0c0c' });
      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = 'commandatlas-postmortem-' + scenarioId + '.png';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setToast('PNG saved ✔');
    } catch {
      setToast('Could not render PNG — try a screenshot instead.');
    }
    setBusy(false);
    setTimeout(() => setToast(''), 2600);
  };

  const copyScore = async () => {
    const text = scoreText(sc, game.result, window.location.origin);
    let ok = false;
    try {
      await navigator.clipboard.writeText(text);
      ok = true;
    } catch {
      try {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        ok = document.execCommand('copy');
        ta.remove();
      } catch {
        ok = false;
      }
    }
    setToast(ok ? 'Score text copied ✔' : 'Copy failed — select and copy manually.');
    setTimeout(() => setToast(''), 2600);
  };

  const previewScore = computeResult(game, game.solved ? game.resolvedMs : elapsed).score;
  const best = store.best[scenarioId];

  return (
    <>
      <div className="wr-grid">
        <Hud sc={sc} game={game} elapsed={elapsed} best={best} previewScore={previewScore} />

        <div className="wr-col">
          <Terminal
            sc={sc}
            game={game}
            lines={lines}
            input={input}
            setInput={setInput}
            onRun={run}
            onClear={() => setLines([])}
            onKeyDown={onKeyDown}
            inputRef={inputRef}
            outRef={outRef}
            palette={palette}
            setPalette={setPalette}
            palTab={palTab}
            setPalTab={setPalTab}
          />
          {game.solved ? (
            <div
              className="wr-panel"
              style={{ marginTop: 12, display: 'flex', flexWrap: 'wrap', gap: 8 }}
            >
              <button
                type="button"
                className="wr-btn wr-btn--primary"
                onClick={() => setShowCard(true)}
              >
                View postmortem card
              </button>
              <button type="button" className="wr-btn" onClick={onNext}>
                Next incident →
              </button>
              <button type="button" className="wr-btn" onClick={onReplay}>
                Replay
              </button>
            </div>
          ) : null}
        </div>

        <Drawer
          sc={sc}
          game={game}
          open={drawerOpen}
          onToggle={() => setDrawerOpen((o) => !o)}
          onHint={revealNextHint}
        />
      </div>

      {showCard && game.result ? (
        <div
          className="wr-modal"
          role="dialog"
          aria-modal="true"
          aria-label="Postmortem summary"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowCard(false);
          }}
        >
          <div className="wr-modal__panel">
            <PostmortemCard
              sc={sc}
              result={game.result}
              cardRef={cardRef}
              dateLabel={meta.dateLabel}
              newBest={meta.newBest}
            />
            <div className="wr-modal__actions">
              <button
                type="button"
                className="wr-btn wr-btn--primary"
                onClick={downloadPng}
                disabled={busy}
              >
                {busy ? 'Rendering…' : '⬇ Download PNG Card'}
              </button>
              <button type="button" className="wr-btn" onClick={copyScore}>
                ⧉ Copy Score Text
              </button>
              <button type="button" className="wr-btn" onClick={onNext}>
                Next incident →
              </button>
              <button type="button" className="wr-btn" onClick={onReplay}>
                ↻ Replay
              </button>
              <button
                type="button"
                className="wr-btn wr-btn--wide"
                onClick={() => setShowCard(false)}
              >
                Close
              </button>
            </div>
            {meta.newRank ? (
              <p className="wr-toast">★ Rank unlocked: {game.result.rankLabel}</p>
            ) : null}
            {toast ? (
              <p className="wr-toast" role="status">
                {toast}
              </p>
            ) : null}
          </div>
        </div>
      ) : null}
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Incident select                                                     */
/* ------------------------------------------------------------------ */

function SelectScreen({ store, onStart }) {
  return (
    <>
      <section className="wr-hero">
        <h1 className="wr-hero__title">
          Production is <em>down.</em>
        </h1>
        <p className="wr-hero__sub">
          Six live-fire incidents. A real shell, a stateful simulated host, a ticking SLA clock.
          Diagnose, isolate, fix and verify — then export your postmortem card.
        </p>
        <div className="wr-stats">
          <span className="wr-pill">
            {store.solved.length}/{SCENARIOS.length} solved
          </span>
          {RANKS.slice()
            .reverse()
            .map((r) => (
              <span
                key={r.id}
                className={'wr-pill' + (store.ranks.includes(r.id) ? ' wr-pill--on' : '')}
              >
                {store.ranks.includes(r.id) ? '★' : '☆'} {r.label}
              </span>
            ))}
        </div>
      </section>
      <div className="wr-cards">
        {SCENARIOS.map((sc) => {
          const best = store.best[sc.id];
          return (
            <article key={sc.id} className="wr-card-inc">
              <div className="wr-card-inc__top">
                <span className="wr-card-inc__num">
                  Incident {String(sc.number).padStart(2, '0')}
                </span>
                <span className="wr-sev">{sc.severity}</span>
              </div>
              <h2 className="wr-card-inc__title">{sc.title}</h2>
              <p className="wr-card-inc__tag">{sc.tagline}</p>
              <div className="wr-tags">
                <span className="wr-tag">{sc.difficulty}</span>
                {sc.tags.map((t) => (
                  <span key={t} className="wr-tag">
                    {t}
                  </span>
                ))}
              </div>
              <div className="wr-card-inc__foot">
                <span className="wr-card-inc__best">
                  {best ? (
                    <>
                      Best <strong>{fmtDuration(best.timeMs)}</strong> · {best.rank}
                    </>
                  ) : (
                    'Unsolved'
                  )}
                </span>
                <button
                  type="button"
                  className="wr-btn wr-btn--primary"
                  onClick={() => onStart(sc.id)}
                >
                  {best ? 'Play again' : 'Start incident'}
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Root                                                                */
/* ------------------------------------------------------------------ */

export default function WarRoomView() {
  const [theme, setTheme] = useState('dark');
  const [store, setStore] = useState(EMPTY_STORE);
  const [view, setView] = useState(null);
  const [runKey, setRunKey] = useState(0);

  useEffect(() => {
    const s = loadStore();
    setStore(s);
    if (s.theme) setTheme(s.theme);
    else if (window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches)
      setTheme('light');
  }, []);

  const toggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    const s = { ...store, theme: next };
    setStore(s);
    saveStore(s);
  };

  const onRecord = (id, result) => {
    const prev = store.best[id];
    const newBest = !prev || result.timeMs < prev.timeMs;
    const newRank = !store.ranks.includes(result.rank);
    const next = {
      ...store,
      best: newBest
        ? {
            ...store.best,
            [id]: {
              timeMs: result.timeMs,
              score: result.score,
              rank: result.rank,
              commands: result.commands,
            },
          }
        : store.best,
      solved: store.solved.includes(id) ? store.solved : [...store.solved, id],
      ranks: newRank ? [...store.ranks, result.rank] : store.ranks,
    };
    setStore(next);
    saveStore(next);
    return { newBest, newRank };
  };

  const start = (id) => {
    setRunKey((k) => k + 1);
    setView(id);
    if (typeof window !== 'undefined') window.scrollTo({ top: 0 });
  };

  const next = () => {
    const idx = SCENARIOS.findIndex((s) => s.id === view);
    start(SCENARIOS[(idx + 1) % SCENARIOS.length].id);
  };

  return (
    <div className="wr-root" data-theme={theme}>
      <div className="wr-wrap">
        <header className="wr-header">
          <div className="wr-brand">
            <span className="wr-brand__logo" aria-hidden="true">
              &gt;_
            </span>
            <div className="wr-brand__text">
              <p className="wr-brand__eyebrow">CommandAtlas</p>
              <p className="wr-brand__title">Incident War-Room</p>
            </div>
          </div>
          <div className="wr-header__actions">
            {view ? (
              <button type="button" className="wr-btn wr-btn--small" onClick={() => setView(null)}>
                ← All incidents
              </button>
            ) : (
              <a className="wr-btn wr-btn--small" href="/">
                CommandAtlas home
              </a>
            )}
            <button
              type="button"
              className="wr-btn wr-btn--small"
              onClick={toggleTheme}
              aria-label="Toggle dark and light theme"
            >
              {theme === 'dark' ? '☀ Light' : '☾ Dark'}
            </button>
          </div>
        </header>

        {view ? (
          <Game
            key={view + ':' + runKey}
            scenarioId={view}
            store={store}
            onRecord={onRecord}
            onNext={next}
            onReplay={() => start(view)}
          />
        ) : (
          <SelectScreen store={store} onStart={start} />
        )}
      </div>
    </div>
  );
}
