'use client';
import Link from 'next/link';

/**
 * Pure presentational card for a single pipeline stage in Explain Command.
 * Renders matched command metadata/link, safety warnings, token-level flag
 * explanations, and the pipeline operator connecting to the next stage.
 */
export default function CommandBreakdownCard({ stage, stageNumber, totalStages }) {
  if (!stage) return null;

  const {
    prefixTokens = [],
    command,
    delegatedCommand,
    tokens = [],
    severity = 'safe',
    warnings = [],
    operatorAfter,
  } = stage;

  const isDanger = severity === 'danger';
  const isWarning = severity === 'warning';

  const getTokenColor = (tok) => {
    if (tok.severity === 'danger') return 'var(--danger)';
    if (tok.severity === 'warning') return 'var(--warning)';
    if (tok.kind === 'command') return 'var(--accent)';
    if (tok.kind === 'flag') return 'var(--warning)';
    if (tok.kind === 'argument') return 'var(--success)';
    if (tok.kind === 'redirect') return 'var(--warning)';
    return 'var(--text-muted)';
  };

  return (
    <div className="stage-wrapper">
      <section
        className={`breakdown-card ${isDanger ? 'card-danger' : isWarning ? 'card-warning' : ''}`}
        aria-label={`Stage ${stageNumber}: ${command.name}`}
      >
        {/* Stage Header */}
        <div className="card-header">
          <div className="header-left">
            <span className="stage-index">
              Stage {stageNumber}/{totalStages}
            </span>

            <div className="command-identity">
              {prefixTokens.map((p, idx) => (
                <span
                  key={`${p.text}-${idx}`}
                  className={`prefix-chip ${p.kind === 'sudo' ? 'prefix-sudo' : ''}`}
                  title={p.note}
                >
                  {p.text}
                </span>
              ))}

              {command.matched ? (
                <Link href={`/command/${command.slug}`} className="command-title-link">
                  {command.displayTokens.join(' ')}
                </Link>
              ) : (
                <span className="command-title-unknown">{command.name}</span>
              )}

              {delegatedCommand && (
                <Link
                  href={`/command/${delegatedCommand.slug}`}
                  className="delegated-chip"
                  title={`xargs delegates execution to ${delegatedCommand.name}`}
                >
                  delegates &rarr; {delegatedCommand.name}
                </Link>
              )}
            </div>
          </div>

          <div className="header-right">
            {isDanger && (
              <span className="risk-badge risk-danger" role="status">
                <span aria-hidden="true">&#9888;</span> DANGER
              </span>
            )}
            {!isDanger && isWarning && (
              <span className="risk-badge risk-warning" role="status">
                <span aria-hidden="true">&#9888;</span> CAUTION
              </span>
            )}

            {command.matched ? (
              <>
                {command.category && <span className="meta-pill">{command.category}</span>}
                {command.difficulty && (
                  <span className={`meta-pill diff-${command.difficulty.toLowerCase()}`}>
                    {command.difficulty}
                  </span>
                )}
                <Link href={`/command/${command.slug}`} className="ref-link">
                  Docs &rarr;
                </Link>
              </>
            ) : (
              <span className="fallback-pill">Unrecognized command</span>
            )}
          </div>
        </div>

        {/* Summary */}
        <div className="card-summary-row">
          {command.matched ? (
            <p className="summary-text">
              {command.summary || 'Matched in local CommandAtlas reference.'}
              {delegatedCommand?.summary
                ? ` Executes ${delegatedCommand.name}: ${delegatedCommand.summary}`
                : ''}
            </p>
          ) : (
            <p className="summary-text muted">
              Not found in the local CommandAtlas dataset. Flags and arguments below use generic
              shell token classification.
            </p>
          )}
        </div>

        {/* Destructive / Warning Alerts */}
        {warnings.length > 0 && (
          <div className="warnings-stack">
            {warnings.map((w, idx) => (
              <div
                key={idx}
                className={`warning-banner ${w.level === 'danger' ? 'banner-danger' : 'banner-warning'}`}
                role="alert"
              >
                <span className="banner-label">
                  {w.level === 'danger' ? '⚠ DANGER:' : '⚠ CAUTION:'}
                </span>
                <span className="banner-msg">{w.message}</span>
              </div>
            ))}
          </div>
        )}

        {/* Prefix + Token Breakdown Table */}
        {(prefixTokens.length > 0 || tokens.length > 0) && (
          <div className="token-list">
            {prefixTokens.map((p, idx) => (
              <div key={`prefix-${idx}`} className="token-row">
                <div className="token-col">
                  <code className={`token-pill ${p.kind === 'sudo' ? 'pill-warning' : ''}`}>
                    {p.text}
                  </code>
                  <span className="token-kind">
                    {p.kind === 'sudo' ? 'PRIVILEGE' : p.kind.toUpperCase()}
                  </span>
                </div>
                <div className="desc-col">
                  <span className="desc-text">{p.note}</span>
                </div>
              </div>
            ))}

            {tokens.map((tok, idx) => (
              <div key={`tok-${idx}`} className="token-row">
                <div className="token-col">
                  <code className="token-pill" style={{ color: getTokenColor(tok) }}>
                    {tok.raw}
                  </code>
                  <span className="token-kind">{tok.kind.toUpperCase()}</span>
                  {tok.severity === 'danger' && (
                    <span className="inline-risk-tag tag-danger">DESTRUCTIVE</span>
                  )}
                  {tok.severity === 'warning' && (
                    <span className="inline-risk-tag tag-warning">CAUTION</span>
                  )}
                </div>

                <div className="desc-col">
                  {tok.kind === 'flag' && tok.resolvedFlags.length > 0 ? (
                    <div className="resolved-flags-group">
                      {tok.resolvedFlags.map((rf, rfIdx) => (
                        <div key={`${rf.flag}-${rfIdx}`} className="resolved-flag-item">
                          {tok.resolvedFlags.length > 1 && (
                            <code
                              className="subflag-code"
                              style={{
                                color:
                                  rf.severity === 'danger'
                                    ? 'var(--danger)'
                                    : rf.severity === 'warning'
                                      ? 'var(--warning)'
                                      : 'var(--accent)',
                              }}
                            >
                              {rf.flag}
                            </code>
                          )}
                          {rf.isRecognized ? (
                            <span className="desc-text">
                              {rf.description}
                              {rf.inlineArg !== null ? ` (value: ${rf.inlineArg})` : ''}
                            </span>
                          ) : (
                            <span className="desc-text fallback-note">
                              Unrecognized flag
                              {command.matched
                                ? ` for ${delegatedCommand?.name || command.name}`
                                : ''}
                              {rf.inlineArg !== null ? ` (value: ${rf.inlineArg})` : ''}
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <span className="desc-text">{tok.note}</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Pipeline / Chain Connector */}
      {operatorAfter && (
        <div className="pipeline-connector" aria-label={`Connected via ${operatorAfter.symbol}`}>
          <div className="connector-line" />
          <div className="operator-badge">
            <code className="operator-symbol">{operatorAfter.symbol}</code>
            <span className="operator-label">{operatorAfter.label}</span>
            <span className="operator-desc">{operatorAfter.description}</span>
          </div>
          <div className="connector-line" />
        </div>
      )}

      <style jsx>{`
        .stage-wrapper {
          display: flex;
          flex-direction: column;
          width: 100%;
        }

        .breakdown-card {
          background-color: var(--bg-surface);
          border: 1px solid var(--border-subtle);
          border-radius: 6px;
          overflow: hidden;
          transition: border-color 0.15s ease;
        }

        .breakdown-card:hover {
          border-color: var(--border-section, #3b434d);
        }

        .breakdown-card.card-danger {
          border-left: 3px solid var(--danger);
        }

        .breakdown-card.card-warning {
          border-left: 3px solid var(--warning);
        }

        .card-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 12px;
          padding: 14px 16px;
          background-color: var(--bg-recessed, var(--bg-elevated));
          border-bottom: 1px solid var(--border-subtle);
          flex-wrap: wrap;
        }

        .header-left {
          display: flex;
          align-items: center;
          gap: 12px;
          flex-wrap: wrap;
          min-width: 0;
        }

        .stage-index {
          font-size: 11px;
          font-weight: 500;
          text-transform: uppercase;
          letter-spacing: 0.04em;
          color: var(--text-muted);
          background-color: var(--bg-elevated);
          border: 1px solid var(--border-subtle);
          border-radius: 4px;
          padding: 3px 8px;
          white-space: nowrap;
        }

        .command-identity {
          display: flex;
          align-items: center;
          gap: 8px;
          flex-wrap: wrap;
        }

        .prefix-chip {
          font-family: var(--font-mono);
          font-size: 13px;
          padding: 2px 7px;
          border-radius: 4px;
          background-color: var(--bg-elevated);
          border: 1px solid var(--border-subtle);
          color: var(--text-muted);
        }

        .prefix-chip.prefix-sudo {
          color: var(--warning);
          border-color: rgba(210, 153, 34, 0.35);
          background-color: rgba(210, 153, 34, 0.1);
        }

        :global(.command-title-link) {
          font-family: var(--font-mono);
          font-size: 16px;
          font-weight: 500;
          color: var(--accent) !important;
          text-decoration: none !important;
        }

        :global(.command-title-link:hover) {
          text-decoration: underline !important;
        }

        .command-title-unknown {
          font-family: var(--font-mono);
          font-size: 16px;
          font-weight: 500;
          color: var(--text-primary);
        }

        :global(.delegated-chip) {
          font-family: var(--font-mono);
          font-size: 12px;
          padding: 2px 8px;
          border-radius: 4px;
          background-color: var(--accent-bg, rgba(79, 140, 255, 0.1));
          border: 1px solid var(--accent);
          color: var(--accent) !important;
          text-decoration: none !important;
        }

        .header-right {
          display: flex;
          align-items: center;
          gap: 8px;
          flex-wrap: wrap;
        }

        .risk-badge {
          display: inline-flex;
          align-items: center;
          gap: 4px;
          font-size: 11px;
          font-weight: 600;
          letter-spacing: 0.04em;
          padding: 3px 8px;
          border-radius: 4px;
        }

        .risk-danger {
          color: var(--danger);
          background-color: rgba(248, 81, 73, 0.12);
          border: 1px solid rgba(248, 81, 73, 0.35);
        }

        .risk-warning {
          color: var(--warning);
          background-color: rgba(210, 153, 34, 0.12);
          border: 1px solid rgba(210, 153, 34, 0.35);
        }

        .meta-pill {
          font-size: 12px;
          color: var(--text-muted);
          background-color: var(--bg-elevated);
          border: 1px solid var(--border-subtle);
          border-radius: 4px;
          padding: 2px 8px;
          text-transform: capitalize;
        }

        .meta-pill.diff-intermediate {
          color: var(--tag-diff-med, var(--warning));
          background-color: var(--tag-diff-bg, rgba(210, 153, 34, 0.12));
        }

        .meta-pill.diff-beginner {
          color: var(--success);
          background-color: rgba(63, 185, 80, 0.12);
        }

        .meta-pill.diff-advanced {
          color: var(--danger);
          background-color: rgba(248, 81, 73, 0.12);
        }

        .fallback-pill {
          font-size: 12px;
          color: var(--text-muted);
          background-color: var(--bg-elevated);
          border: 1px solid var(--border-subtle);
          border-radius: 4px;
          padding: 2px 8px;
        }

        :global(.ref-link) {
          font-size: 12px;
          font-weight: 500;
          color: var(--accent) !important;
          padding: 4px 10px;
          min-height: 32px;
          display: inline-flex;
          align-items: center;
          border: 1px solid var(--border-subtle);
          border-radius: 4px;
          background-color: var(--bg-elevated);
          text-decoration: none !important;
        }

        :global(.ref-link:hover) {
          border-color: var(--accent);
        }

        .card-summary-row {
          padding: 12px 16px;
          border-bottom: 1px solid var(--border-subtle);
        }

        .summary-text {
          font-size: 14px;
          line-height: 1.5;
          color: var(--text-secondary, var(--text-primary));
          margin: 0;
        }

        .summary-text.muted {
          color: var(--text-muted);
        }

        .warnings-stack {
          display: flex;
          flex-direction: column;
          gap: 8px;
          padding: 12px 16px;
          background-color: var(--bg-recessed, var(--bg-base));
          border-bottom: 1px solid var(--border-subtle);
        }

        .warning-banner {
          display: flex;
          align-items: baseline;
          gap: 8px;
          font-size: 13px;
          line-height: 1.45;
          padding: 8px 12px;
          border-radius: 4px;
          border: 1px solid var(--border-subtle);
          flex-wrap: wrap;
        }

        .banner-danger {
          background-color: rgba(248, 81, 73, 0.08);
          border-left: 3px solid var(--danger);
        }

        .banner-danger .banner-label {
          color: var(--danger);
          font-weight: 600;
        }

        .banner-warning {
          background-color: rgba(210, 153, 34, 0.08);
          border-left: 3px solid var(--warning);
        }

        .banner-warning .banner-label {
          color: var(--warning);
          font-weight: 600;
        }

        .banner-msg {
          color: var(--text-primary);
        }

        .token-list {
          display: flex;
          flex-direction: column;
        }

        .token-row {
          display: grid;
          grid-template-columns: minmax(180px, 240px) 1fr;
          gap: 12px;
          padding: 12px 16px;
          border-bottom: 1px solid var(--border-subtle);
          align-items: start;
        }

        .token-row:last-child {
          border-bottom: none;
        }

        .token-col {
          display: flex;
          align-items: center;
          gap: 8px;
          flex-wrap: wrap;
          min-width: 0;
        }

        .token-pill {
          font-family: var(--font-mono);
          font-size: 13px;
          background-color: var(--bg-recessed, var(--bg-elevated));
          border: 1px solid var(--border-subtle);
          border-radius: 4px;
          padding: 3px 8px;
          word-break: break-word;
        }

        .token-pill.pill-warning {
          color: var(--warning);
        }

        .token-kind {
          font-size: 10px;
          font-weight: 600;
          letter-spacing: 0.05em;
          color: var(--text-muted);
        }

        .inline-risk-tag {
          font-size: 10px;
          font-weight: 600;
          padding: 2px 6px;
          border-radius: 3px;
        }

        .tag-danger {
          color: var(--danger);
          background-color: rgba(248, 81, 73, 0.12);
          border: 1px solid rgba(248, 81, 73, 0.3);
        }

        .tag-warning {
          color: var(--warning);
          background-color: rgba(210, 153, 34, 0.12);
          border: 1px solid rgba(210, 153, 34, 0.3);
        }

        .desc-col {
          display: flex;
          flex-direction: column;
          justify-content: center;
          min-height: 26px;
          min-width: 0;
        }

        .desc-text {
          font-size: 13.5px;
          line-height: 1.5;
          color: var(--text-secondary, var(--text-muted));
          word-break: break-word;
        }

        .fallback-note {
          color: var(--text-muted);
          font-style: italic;
        }

        .resolved-flags-group {
          display: flex;
          flex-direction: column;
          gap: 6px;
        }

        .resolved-flag-item {
          display: flex;
          align-items: baseline;
          gap: 8px;
          flex-wrap: wrap;
        }

        .subflag-code {
          font-family: var(--font-mono);
          font-size: 12.5px;
          background-color: var(--bg-recessed, var(--bg-elevated));
          border: 1px solid var(--border-subtle);
          border-radius: 3px;
          padding: 1px 6px;
          flex-shrink: 0;
        }

        .pipeline-connector {
          display: flex;
          flex-direction: column;
          align-items: center;
          margin: 0 auto;
          width: 100%;
        }

        .connector-line {
          width: 1px;
          height: 12px;
          background-color: var(--border-subtle);
        }

        .operator-badge {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          padding: 6px 12px;
          background-color: var(--bg-recessed, var(--bg-surface));
          border: 1px solid var(--border-subtle);
          border-radius: 4px;
          flex-wrap: wrap;
          justify-content: center;
          max-width: 100%;
        }

        .operator-symbol {
          font-family: var(--font-mono);
          font-size: 13px;
          font-weight: 500;
          color: var(--accent);
        }

        .operator-label {
          font-size: 11px;
          font-weight: 600;
          letter-spacing: 0.04em;
          color: var(--text-primary);
        }

        .operator-desc {
          font-size: 12px;
          color: var(--text-muted);
        }

        @media (max-width: 640px) {
          .token-row {
            grid-template-columns: 1fr;
            gap: 6px;
          }

          .card-header {
            align-items: flex-start;
          }
        }
      `}</style>
    </div>
  );
}
