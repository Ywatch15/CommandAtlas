'use client';
import { useState, useEffect, useMemo } from 'react';
import AppShell from '@/components/layout/AppShell.jsx';
import CommandBreakdownCard from '@/components/explain/CommandBreakdownCard.jsx';
import EmptyState from '@/components/common/EmptyState.jsx';
import { db } from '@/lib/db/index.js';
import { isClientOffline, resolveCatalogItems, subscribeOnlineStatus } from '@/lib/db/hooks.js';
import {
  buildCommandLookup,
  deconstructOneLiner,
  EXAMPLE_ONELINERS,
} from '@/lib/explain/deconstructor.js';

export default function ExplainPageClient({ staticCommandsIndex = [], staticAllCategories = [] }) {
  const [commandsList, setCommandsList] = useState(staticCommandsIndex);
  const [allCategories, setAllCategories] = useState(staticAllCategories);
  const [inputCmd, setInputCmd] = useState(EXAMPLE_ONELINERS[0].command);

  // Hydrate initial ?q= query parameter and merge offline IndexedDB commands
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const qParam = new URLSearchParams(window.location.search).get('q');
      if (qParam && qParam.trim()) {
        setInputCmd(qParam);
      }
    }

    let active = true;
    async function loadOfflineCommands() {
      const offline = isClientOffline();
      try {
        const localCmds = await db.commands.toArray();
        const localCats = await db.categories.toArray();
        if (!active) return;
        setCommandsList(resolveCatalogItems(staticCommandsIndex, localCmds, offline));
        setAllCategories(resolveCatalogItems(staticAllCategories, localCats, offline));
      } catch {
        if (!active) return;
        if (offline) {
          setCommandsList([]);
          setAllCategories([]);
        }
      }
    }
    loadOfflineCommands();
    const unsub = subscribeOnlineStatus(loadOfflineCommands);
    return () => {
      active = false;
      unsub();
    };
  }, [staticCommandsIndex, staticAllCategories]);

  const lookup = useMemo(() => buildCommandLookup(commandsList), [commandsList]);
  const analysis = useMemo(() => deconstructOneLiner(inputCmd, lookup), [inputCmd, lookup]);

  const sidebarItems = (allCategories || []).map((cat) => ({
    label: cat.frontmatter?.name || cat.name || cat.slug,
    href: `/category/${cat.slug}`,
  }));

  const getPreviewTokenColor = (tok) => {
    if (tok.severity === 'danger') return 'var(--danger)';
    if (tok.severity === 'warning') return 'var(--warning)';
    if (tok.kind === 'command') return 'var(--accent)';
    if (tok.kind === 'flag') return 'var(--warning)';
    if (tok.kind === 'argument') return 'var(--success)';
    return 'var(--text-muted)';
  };

  return (
    <AppShell sidebarItems={sidebarItems}>
      <div className="explain-container">
        <header className="explain-header">
          <span className="explain-eyebrow">One-Liner Deconstructor</span>
          <h1 className="explain-title">Explain Command</h1>
          <p className="explain-subtitle">
            Paste any shell pipeline or chained one-liner to split operators, explain flags from the
            local CommandAtlas corpus, and detect destructive options offline.
          </p>
        </header>

        {/* Input Well */}
        <section className="input-section" aria-label="Command input">
          <div className="terminal-input-box">
            <span className="prompt-sigil" aria-hidden="true">
              $
            </span>
            <input
              type="text"
              value={inputCmd}
              onChange={(e) => setInputCmd(e.target.value)}
              placeholder='Paste a command (e.g. find . -name "*.log" | xargs grep -i "error")'
              aria-label="Shell one-liner input"
              className="terminal-input"
              spellCheck={false}
              autoCapitalize="off"
              autoCorrect="off"
            />
            {inputCmd && (
              <button
                type="button"
                onClick={() => setInputCmd('')}
                className="clear-btn"
                aria-label="Clear command input"
              >
                Clear
              </button>
            )}
          </div>

          {/* Preset Examples */}
          <div className="examples-row">
            <span className="examples-label">Examples:</span>
            <div className="examples-chips">
              {EXAMPLE_ONELINERS.map((ex) => {
                const isSelected = inputCmd.trim() === ex.command;
                return (
                  <button
                    key={ex.label}
                    type="button"
                    onClick={() => setInputCmd(ex.command)}
                    className={`example-chip ${isSelected ? 'active' : ''}`}
                  >
                    {ex.label}
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Parse Diagnostics Banner (syntax errors & dangling syntax warnings) */}
        {analysis.hasInput && analysis.parseErrors?.length > 0 && (
          <section className="parse-diagnostics" aria-label="Shell syntax diagnostics">
            {analysis.parseErrors.map((err, idx) => (
              <div
                key={`${err.code}-${idx}`}
                className={`diagnostic-banner ${err.level === 'error' ? 'diag-error' : 'diag-warning'}`}
                role="alert"
              >
                <span className="diag-badge">
                  {err.level === 'error' ? '⚠ SYNTAX ERROR' : '⚠ SYNTAX WARNING'}
                </span>
                <span className="diag-message">{err.message}</span>
              </div>
            ))}
          </section>
        )}

        {/* Live Syntax & Safety Overview Strip */}
        {analysis.hasInput && analysis.stages.length > 0 && (
          <section className="overview-strip" aria-label="Command overview and safety assessment">
            <div className="overview-top">
              <div className="stage-count-meta">
                <span>
                  {analysis.stages.length} {analysis.stages.length === 1 ? 'Stage' : 'Stages'}
                </span>
                <span className="dot-sep">&middot;</span>
                <span>
                  {analysis.stages.filter((s) => s.command.matched).length} matched in atlas
                </span>
              </div>

              <div
                className={`overall-risk risk-${analysis.overallSeverity}`}
                role="status"
                aria-live="polite"
              >
                {analysis.overallSeverity === 'danger' && (
                  <>
                    <span aria-hidden="true">&#9888;</span> Destructive options detected
                  </>
                )}
                {analysis.overallSeverity === 'warning' && (
                  <>
                    <span aria-hidden="true">&#9888;</span> Caution: mutating or privileged options
                  </>
                )}
                {analysis.overallSeverity === 'safe' && (
                  <>
                    <span aria-hidden="true">&#10003;</span> No destructive flags detected
                  </>
                )}
              </div>
            </div>

            {/* Functional Syntax Preview Strip */}
            <div className="syntax-preview-well">
              {analysis.stages.map((stage, sIdx) => (
                <span key={stage.index} className="syntax-stage-inline">
                  {stage.prefixTokens.map((p, pIdx) => (
                    <span
                      key={`pre-${sIdx}-${pIdx}`}
                      style={{ color: p.kind === 'sudo' ? 'var(--warning)' : 'var(--text-muted)' }}
                    >
                      {p.text}{' '}
                    </span>
                  ))}
                  <span style={{ color: 'var(--accent)' }}>
                    {stage.command.displayTokens.join(' ')}{' '}
                  </span>
                  {stage.tokens.map((tok, tIdx) => (
                    <span key={`tok-${sIdx}-${tIdx}`} style={{ color: getPreviewTokenColor(tok) }}>
                      {tok.raw}{' '}
                    </span>
                  ))}
                  {stage.operatorAfter && (
                    <span style={{ color: 'var(--text-muted)' }}>
                      {stage.operatorAfter.symbol}{' '}
                    </span>
                  )}
                </span>
              ))}
            </div>
          </section>
        )}

        {/* Vertical Breakdown Cards */}
        {analysis.hasInput && analysis.stages.length > 0 ? (
          <div className="cards-stack">
            {analysis.stages.map((stage, idx) => (
              <CommandBreakdownCard
                key={`${stage.index}-${stage.command.name}`}
                stage={stage}
                stageNumber={idx + 1}
                totalStages={analysis.stages.length}
              />
            ))}
          </div>
        ) : !analysis.hasInput ? (
          <EmptyState
            title="Enter a shell command above to deconstruct it"
            message="Supports pipes (| and |&), chains (&&, ||, ;), quoted arguments, bundled flags (-rf), and sudo / xargs delegation offline."
            actionLabel="Load Example Command"
            onAction={() => setInputCmd(EXAMPLE_ONELINERS[0].command)}
          />
        ) : null}
      </div>

      <style jsx>{`
        .explain-container {
          max-width: 920px;
          margin: 0 auto;
          display: flex;
          flex-direction: column;
          gap: var(--space-section, 24px);
          width: 100%;
          min-width: 0;
        }

        .explain-header {
          display: flex;
          flex-direction: column;
          gap: 6px;
        }

        .explain-eyebrow {
          font-size: 11px;
          font-weight: 600;
          text-transform: uppercase;
          letter-spacing: 0.05em;
          color: var(--accent);
        }

        .explain-title {
          font-size: 28px;
          font-weight: 500;
          color: var(--text-primary);
          letter-spacing: -0.02em;
          margin: 0;
        }

        .explain-subtitle {
          font-size: 14px;
          color: var(--text-secondary, var(--text-muted));
          line-height: 1.5;
          margin: 0;
        }

        .input-section {
          display: flex;
          flex-direction: column;
          gap: 12px;
        }

        .terminal-input-box {
          display: flex;
          align-items: center;
          gap: 10px;
          background-color: var(--bg-recessed, var(--bg-elevated));
          border: 1px solid var(--border-subtle);
          border-left: 3px solid var(--accent);
          border-radius: 6px;
          padding: 8px 14px;
          min-height: 52px;
          transition:
            border-color 0.15s ease,
            box-shadow 0.2s ease;
        }

        .terminal-input-box:focus-within {
          border-color: var(--accent);
          box-shadow:
            0 0 0 1px var(--accent),
            box-shadow: 0 0 18px var(--accent-soft);
        }

        .prompt-sigil {
          font-family: var(--font-mono);
          font-size: 15px;
          font-weight: 600;
          color: var(--accent);
          user-select: none;
          flex-shrink: 0;
        }

        .terminal-input {
          flex: 1;
          min-width: 0;
          background: transparent;
          border: none;
          outline: none;
          color: var(--text-primary);
          font-family: var(--font-mono);
          font-size: 14px;
          line-height: 1.5;
          min-height: 36px;
        }

        .terminal-input::placeholder {
          color: var(--text-muted);
        }

        .clear-btn {
          background-color: var(--bg-elevated);
          color: var(--text-muted);
          border: 1px solid var(--border-subtle);
          border-radius: 4px;
          padding: 6px 12px;
          font-size: 12px;
          font-weight: 500;
          cursor: pointer;
          min-height: 36px;
          flex-shrink: 0;
          transition:
            border-color 0.15s ease,
            color 0.15s ease;
        }

        .clear-btn:hover {
          color: var(--text-primary);
          border-color: var(--text-muted);
        }

        .examples-row {
          display: flex;
          align-items: center;
          gap: 10px;
          flex-wrap: wrap;
        }

        .examples-label {
          font-size: 12px;
          font-weight: 500;
          color: var(--text-muted);
          flex-shrink: 0;
        }

        .examples-chips {
          display: flex;
          align-items: center;
          gap: 8px;
          flex-wrap: wrap;
        }

        .example-chip {
          background-color: var(--bg-surface);
          color: var(--text-secondary, var(--text-muted));
          border: 1px solid var(--border-subtle);
          border-radius: 4px;
          padding: 6px 12px;
          font-size: 12px;
          font-weight: 500;
          cursor: pointer;
          min-height: 36px;
          transition:
            border-color 0.15s ease,
            color 0.15s ease,
            background-color 0.15s ease;
        }

        .example-chip:hover {
          color: var(--text-primary);
          border-color: var(--text-muted);
        }

        .example-chip.active {
          color: var(--accent);
          border-color: var(--accent);
          background-color: var(--accent-bg, var(--bg-elevated));
        }

        .overview-strip {
          background-color: var(--bg-surface);
          border: 1px solid var(--border-subtle);
          border-radius: 6px;
          padding: 14px 16px;
          display: flex;
          flex-direction: column;
          gap: 10px;
        }

        .overview-top {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 12px;
          flex-wrap: wrap;
        }

        .stage-count-meta {
          font-size: 12px;
          color: var(--text-muted);
          display: flex;
          align-items: center;
          gap: 8px;
        }

        .overall-risk {
          font-size: 12px;
          font-weight: 500;
          padding: 4px 10px;
          border-radius: 4px;
          display: inline-flex;
          align-items: center;
          gap: 6px;
          border: 1px solid var(--border-subtle);
        }

        .overall-risk.risk-danger {
          color: var(--danger);
          background-color: var(--callout-danger-bg);
          border-color: var(--callout-danger-border);
        }

        .overall-risk.risk-warning {
          color: var(--warning);
          background-color: var(--callout-warn-bg);
          border-color: var(--callout-warn-border);
        }

        .overall-risk.risk-safe {
          color: var(--success);
          background-color: rgba(16, 185, 129, 0.1);
          border-color: rgba(16, 185, 129, 0.3);
        }

        .syntax-preview-well {
          background-color: var(--bg-recessed, var(--bg-base));
          border: 1px solid var(--border-subtle);
          border-radius: 4px;
          padding: 10px 12px;
          font-family: var(--font-mono);
          font-size: 13.5px;
          line-height: 1.6;
          overflow-x: auto;
          white-space: pre-wrap;
          word-break: break-word;
        }

        .cards-stack {
          display: flex;
          flex-direction: column;
        }

        .parse-diagnostics {
          display: flex;
          flex-direction: column;
          gap: 8px;
        }

        .diagnostic-banner {
          display: flex;
          align-items: baseline;
          gap: 10px;
          padding: 12px 14px;
          border-radius: 6px;
          border: 1px solid var(--border-subtle);
          font-size: 13px;
          line-height: 1.5;
          flex-wrap: wrap;
        }

        .diag-error {
          background-color: var(--callout-danger-bg);
          border-left: 3px solid var(--danger);
        }

        .diag-error .diag-badge {
          color: var(--danger);
          font-weight: 600;
          font-size: 11px;
          letter-spacing: 0.04em;
        }

        .diag-warning {
          background-color: var(--callout-warn-bg);
          border-left: 3px solid var(--warning);
        }

        .diag-warning .diag-badge {
          color: var(--warning);
          font-weight: 600;
          font-size: 11px;
          letter-spacing: 0.04em;
        }

        .diag-message {
          color: var(--text-primary);
        }

        .empty-explain-state {
          background-color: var(--bg-surface);
          border: 1px solid var(--border-subtle);
          border-radius: 6px;
          padding: 32px 20px;
          text-align: center;
        }

        .empty-title {
          font-size: 15px;
          font-weight: 500;
          color: var(--text-primary);
          margin-bottom: 8px;
        }

        .empty-sub {
          font-size: 13px;
          color: var(--text-muted);
          line-height: 1.6;
          margin: 0;
        }

        @media (max-width: 640px) {
          .explain-title {
            font-size: 24px;
          }

          .example-chip,
          .clear-btn {
            min-height: 44px;
          }
        }
      `}</style>
    </AppShell>
  );
}
