'use client';
import { useState, useEffect } from 'react';
import Link from 'next/link';
import AccordionHeader from '@/components/common/AccordionHeader.jsx';
import Badge from '@/components/ui/Badge.jsx';
import CommandIcon from '@/components/ui/CommandIcon.jsx';
import TerminalBlock from '@/components/ui/TerminalBlock.jsx';
import { parseAndSanitizeMarkdown } from '@/lib/markdown.js';
import { db } from '@/lib/db/index.js';
import { addCardToDeck } from '@/lib/db/reviewDeck.js';

const DIFF_VARIANT = {
  beginner: 'beginner',
  intermediate: 'intermediate',
  med: 'intermediate',
  advanced: 'advanced',
};

/**
 * Shared QACard component used by BOTH /interview-prep and /practice.
 * - mode="interview": Flashcard accordion with animated Reveal answer + Got it / Review again mastery actions
 * - mode="practice": Split-pane challenge view with Hint -> Solution ladder, TerminalBlock solution,
 *   quick command check, and reduced-motion-safe solved celebration
 */
export default function QACard({
  mode = 'interview',
  title,
  commandSlug,
  difficulty = 'intermediate',
  topic,

  // Interview mode props
  isOpen = false,
  onToggle,
  qaPairs = [],
  revealedQuestions = null,
  onToggleRevealQuestion = null,
  questionConfidence = null,
  onMarkConfidence = null,

  // Practice mode props
  problems = null,
  scenarioHtml,
  hintHtml,
  solutionHtml,
  isSolved = false,
  justSolved = false,
  onToggleSolved,
  onBackToList,
  selectedIndex,
  totalCount,
  onPrev,
  onNext,
}) {
  const [openHints, setOpenHints] = useState({});
  const [unlockedHints, setUnlockedHints] = useState({});
  const [openSolutions, setOpenSolutions] = useState({});
  const [tryInputs, setTryInputs] = useState({});
  const [tryStatus, setTryStatus] = useState({});
  const [localRevealed, setLocalRevealed] = useState({});
  const [localConfidence, setLocalConfidence] = useState({});
  const [inDeckIds, setInDeckIds] = useState(() => new Set());

  // Reset per-question disclosure and quick-check inputs cleanly when switching commands
  useEffect(() => {
    setOpenHints({});
    setUnlockedHints({});
    setOpenSolutions({});
    setTryInputs({});
    setTryStatus({});
    setLocalRevealed({});
  }, [commandSlug]);

  useEffect(() => {
    if (mode !== 'interview' || !commandSlug) return;
    let active = true;
    db.reviewDeck
      .filter((c) => c.sourceSlug === commandSlug)
      .toArray()
      .then((rows) => {
        if (active) setInDeckIds(new Set(rows.map((r) => r.id)));
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [mode, commandSlug]);

  if (mode === 'interview') {
    const isQuestionRevealed = (idx) => {
      const key = `${commandSlug}:${idx}`;
      if (revealedQuestions instanceof Set) return revealedQuestions.has(key);
      return Boolean(localRevealed[idx]);
    };

    const getConfidence = (idx) => {
      const key = `${commandSlug}:${idx}`;
      if (questionConfidence && typeof questionConfidence.get === 'function') {
        return questionConfidence.get(key) || null;
      }
      return localConfidence[idx] || null;
    };

    const markConfidence = (idx, status) => {
      if (onMarkConfidence) {
        onMarkConfidence(commandSlug, idx, status);
      } else {
        setLocalConfidence((prev) => ({ ...prev, [idx]: status }));
      }
    };

    const masteredInCardCount = qaPairs.filter((_, idx) => getConfidence(idx) === 'got-it').length;

    const toggleFlashcardAnswer = (idx) => {
      if (onToggleRevealQuestion) {
        onToggleRevealQuestion(commandSlug, idx);
      } else {
        setLocalRevealed((prev) => ({ ...prev, [idx]: !prev[idx] }));
      }
    };

    return (
      <div className={`qa-accordion-card ca-card ${isOpen ? 'open border-border-section' : ''}`}>
        <AccordionHeader
          title={title || commandSlug}
          isOpen={isOpen}
          onToggle={onToggle}
          prefix={<CommandIcon slug={commandSlug} category={topic} size={16} active={isOpen} />}
          rightContent={
            <>
              <span className="font-mono text-[11.5px] text-text-muted bg-recessed border border-border-subtle rounded px-2 py-0.5 whitespace-nowrap">
                {masteredInCardCount} / {qaPairs.length} got it
              </span>
              <Badge
                variant={DIFF_VARIANT[(difficulty || '').toLowerCase()] || 'default'}
                className="uppercase tracking-wider text-[11px]"
              >
                {difficulty}
              </Badge>
              {commandSlug && (
                <Link
                  href={`/command/${commandSlug}`}
                  onClick={(e) => e.stopPropagation()}
                  className="inline-flex items-center px-2.5 py-1 min-h-[44px] sm:min-h-[32px] rounded text-[12px] font-medium text-text-muted hover:text-accent-primary hover:bg-hover border border-transparent hover:border-border-subtle no-underline hover:no-underline transition-colors duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary"
                >
                  Ref &rarr;
                </Link>
              )}
            </>
          }
        />

        <div className="ca-expand" data-open={isOpen ? 'true' : 'false'}>
          <div className="ca-expand-inner">
            <div className="qa-accordion-body">
              {qaPairs.map((pair, idx) => {
                const revealed = isQuestionRevealed(idx);
                const conf = getConfidence(idx);
                return (
                  <div
                    key={idx}
                    className={`iq-card transition-colors duration-fast ${
                      conf === 'got-it'
                        ? 'border-success/35'
                        : conf === 'review-again'
                          ? 'border-[var(--callout-warn-border)]'
                          : ''
                    }`}
                  >
                    <div className="iq-question-row">
                      <div className="iq-question-block">
                        <span className="iq-q-prefix">Q{idx + 1}.</span>
                        <span className="iq-q-text">{pair.question}</span>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {conf === 'got-it' && <Badge variant="beginner">Got it</Badge>}
                        {conf === 'review-again' && (
                          <Badge variant="intermediate">Review again</Badge>
                        )}
                        <button
                          type="button"
                          className={`ca-press iq-reveal-btn ${revealed ? 'revealed' : ''}`}
                          onClick={() => toggleFlashcardAnswer(idx)}
                          aria-expanded={revealed}
                        >
                          {revealed ? 'Hide answer' : 'Reveal answer'}
                        </button>
                      </div>
                    </div>

                    <div className="ca-expand" data-open={revealed ? 'true' : 'false'}>
                      <div className="ca-expand-inner">
                        <div className="pt-2 flex flex-col gap-3">
                          <div className="iq-answer-block">
                            <span className="iq-a-prefix">A:</span>
                            <div
                              className="iq-a-text markdown-body"
                              dangerouslySetInnerHTML={{
                                __html: pair.answerHtml || parseAndSanitizeMarkdown(pair.answer),
                              }}
                            />
                          </div>

                          <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-border-subtle/70">
                            <button
                              type="button"
                              onClick={async () => {
                                const cardId = `${commandSlug}:${idx}`;
                                await addCardToDeck({
                                  id: cardId,
                                  front: pair.question,
                                  back: pair.answer,
                                  deck: (topic || 'general').split('/')[0],
                                  sourceType: 'interview',
                                  sourceSlug: commandSlug,
                                });
                                setInDeckIds((prev) => new Set([...prev, cardId]));
                              }}
                              className={`ca-press min-h-[36px] px-3 py-1 rounded-[var(--radius-sm)] border text-[12px] font-medium cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary ${
                                inDeckIds.has(`${commandSlug}:${idx}`)
                                  ? 'bg-accent-primary/15 border-accent-primary/45 text-accent-primary'
                                  : 'bg-recessed border-border-subtle text-text-secondary hover:bg-hover hover:text-text-primary'
                              }`}
                            >
                              {inDeckIds.has(`${commandSlug}:${idx}`)
                                ? '✓ In deck'
                                : '+ Add to deck'}
                            </button>
                            <button
                              type="button"
                              onClick={() => markConfidence(idx, 'review-again')}
                              aria-pressed={conf === 'review-again'}
                              className={`ca-press min-h-[36px] px-3 py-1 rounded-[var(--radius-sm)] border text-[12px] font-medium cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary ${
                                conf === 'review-again'
                                  ? 'bg-[var(--callout-warn-bg)] border-[var(--callout-warn-border)] text-warning'
                                  : 'bg-recessed border-border-subtle text-text-secondary hover:bg-hover hover:text-text-primary'
                              }`}
                            >
                              ↻ Review again
                            </button>
                            <button
                              type="button"
                              onClick={() => markConfidence(idx, 'got-it')}
                              aria-pressed={conf === 'got-it'}
                              className={`ca-press min-h-[36px] px-3 py-1 rounded-[var(--radius-sm)] border text-[12px] font-medium cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary ${
                                conf === 'got-it'
                                  ? 'bg-success/15 border-success/45 text-success'
                                  : 'bg-recessed border-border-subtle text-text-secondary hover:bg-hover hover:text-success'
                              }`}
                            >
                              ✓ Got it
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <style jsx>{`
          .qa-accordion-card {
            background-color: var(--bg-elevated);
            border: 1px solid var(--border-subtle);
            border-radius: 6px;
            margin-bottom: 12px;
            overflow: hidden;
            transition: border-color 150ms ease;
          }

          .qa-accordion-card:hover {
            border-color: var(--border-section);
          }

          .qa-accordion-card.open {
            border-color: var(--border-section);
          }

          .qa-accordion-body {
            padding: 16px 18px;
            border-top: 1px solid var(--border-subtle);
            display: flex;
            flex-direction: column;
            gap: 16px;
            background-color: var(--bg-canvas);
          }

          .iq-card {
            background-color: var(--bg-elevated);
            border: 1px solid var(--border-subtle);
            border-radius: 6px;
            padding: 14px 16px;
            display: flex;
            flex-direction: column;
            gap: 10px;
          }

          .iq-question-row {
            display: flex;
            flex-wrap: wrap;
            align-items: flex-start;
            justify-content: space-between;
            gap: 12px;
          }

          .iq-question-block {
            display: flex;
            align-items: baseline;
            gap: 8px;
            flex: 1 1 260px;
            min-width: 0;
          }

          .iq-reveal-btn {
            appearance: none;
            -webkit-appearance: none;
            padding: 6px 12px;
            min-height: 36px;
            border-radius: 6px;
            border: 1px solid var(--border-subtle);
            background-color: var(--bg-recessed);
            color: var(--text-primary);
            font-family: var(--font-ui);
            font-size: 12px;
            font-weight: 500;
            cursor: pointer;
            flex-shrink: 0;
            transition:
              background-color 150ms ease,
              border-color 150ms ease,
              color 150ms ease;
          }

          .iq-reveal-btn:hover {
            background-color: var(--bg-hover);
            border-color: var(--accent-primary);
            color: var(--accent-primary);
          }

          .iq-reveal-btn.revealed {
            background-color: var(--accent-bg);
            border-color: var(--accent-primary);
            color: var(--accent-primary);
          }

          .iq-reveal-btn:focus-visible {
            outline: 2px solid var(--accent-primary);
            outline-offset: 1px;
          }

          .iq-q-prefix {
            color: var(--accent-primary);
            font-weight: 700;
            font-size: 15px;
            flex-shrink: 0;
          }

          .iq-q-text {
            color: var(--text-primary);
            font-weight: 600;
            font-size: 14px;
            line-height: 1.5;
          }

          .iq-answer-block {
            display: flex;
            align-items: flex-start;
            gap: 8px;
            border-left: 2px solid var(--accent-primary);
            padding-left: 12px;
            margin-left: 2px;
          }

          .iq-a-prefix {
            color: var(--accent-primary);
            font-weight: 700;
            font-size: 14px;
            flex-shrink: 0;
            margin-top: 2px;
          }

          .iq-a-text {
            color: var(--text-secondary);
            font-size: 13.5px;
            line-height: 1.6;
            flex: 1;
            min-width: 0;
            overflow-x: auto;
          }

          @media (max-width: 640px) {
            .qa-accordion-body {
              padding: 12px 14px;
            }

            .iq-reveal-btn {
              min-height: 44px;
            }

            .iq-card {
              padding: 12px;
            }
          }
        `}</style>
      </div>
    );
  }

  const problemList =
    Array.isArray(problems) && problems.length > 0
      ? problems
      : scenarioHtml || hintHtml || solutionHtml
        ? [{ problemHtml: scenarioHtml, hintHtml, solutionHtml, expectedCommand: '' }]
        : [];

  const handleToggleHint = (idx) => {
    setOpenHints((prev) => {
      const next = !prev[idx];
      if (next) {
        setUnlockedHints((u) => ({ ...u, [idx]: true }));
      }
      return { ...prev, [idx]: next };
    });
  };

  const handleToggleSolution = (idx) => {
    setOpenSolutions((prev) => ({ ...prev, [idx]: !prev[idx] }));
  };

  const handleCheckCommand = (idx, expectedCmd) => {
    const normalize = (s) =>
      String(s || '')
        .trim()
        .replace(/\s+/g, ' ');
    const userVal = normalize(tryInputs[idx]);
    const targetVal = normalize(expectedCmd);
    if (!userVal) {
      setTryStatus((prev) => ({ ...prev, [idx]: 'empty' }));
      return;
    }
    const isMatch =
      userVal === targetVal || userVal.replace(/["']/g, '') === targetVal.replace(/["']/g, '');
    setTryStatus((prev) => ({ ...prev, [idx]: isMatch ? 'match' : 'mismatch' }));
  };

  const resetDisclosures = () => {
    setOpenHints({});
    setUnlockedHints({});
    setOpenSolutions({});
    setTryInputs({});
    setTryStatus({});
  };

  return (
    <div className="qa-practice-card">
      <div className="pb-4 mb-5 border-b border-border-subtle">
        {onBackToList && (
          <div className="mb-3 md:hidden">
            <button
              type="button"
              onClick={onBackToList}
              className="ca-press inline-flex items-center gap-1.5 px-3 py-2 min-h-[44px] rounded-md bg-recessed border border-border-subtle text-[13px] font-medium text-accent-primary hover:bg-hover hover:border-border-section cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary"
            >
              &larr; All problems
            </button>
          </div>
        )}
        <AccordionHeader
          collapsible={false}
          title={title || commandSlug}
          prefix={<CommandIcon slug={commandSlug} category={topic} size={17} active />}
          className="!p-0 !min-h-0 !bg-transparent"
          rightContent={
            <>
              {topic && (
                <Badge variant="accent" className="uppercase tracking-wider text-[11px]">
                  {topic}
                </Badge>
              )}
              <Badge
                variant={DIFF_VARIANT[(difficulty || '').toLowerCase()] || 'default'}
                className="uppercase tracking-wider text-[11px]"
              >
                {difficulty}
              </Badge>
              {onToggleSolved && (
                <button
                  type="button"
                  className={`ca-press solved-toggle-btn ${isSolved ? 'is-solved' : ''} ${
                    justSolved ? 'ca-celebrate' : ''
                  }`}
                  onClick={onToggleSolved}
                >
                  {isSolved ? '✓ Solved' : 'Mark Solved'}
                </button>
              )}
            </>
          }
        />
      </div>

      {/* Per-question Challenges with Hint -> Solution Progressive Ladder */}
      <div className="challenges-stack">
        {problemList.map((prob, pIdx) => {
          const isHintOpen = Boolean(openHints[pIdx]);
          const isSolOpen = Boolean(openSolutions[pIdx]);
          const hasHint = Boolean(prob.hintHtml);
          const solutionUnlocked = !hasHint || Boolean(unlockedHints[pIdx]) || isSolOpen;
          const checkState = tryStatus[pIdx] || null;

          return (
            <div key={`${commandSlug || 'prob'}-${pIdx}`} className="challenge-block">
              <div className="challenge-header">
                <h2 className="section-label" style={{ marginBottom: 0 }}>
                  {problemList.length > 1 ? `Challenge ${pIdx + 1}` : 'Challenge Scenario'}
                </h2>
                {hasHint && (prob.solutionHtml || prob.solutionCode) && (
                  <span className="text-[11px] font-mono text-text-muted">
                    Ladder: 1. Hint &rarr; 2. Solution
                  </span>
                )}
              </div>

              {prob.problemHtml && (
                <div
                  className="markdown-body content-scroll"
                  dangerouslySetInnerHTML={{ __html: prob.problemHtml }}
                />
              )}

              {/* Quick "Try Command" Check Input */}
              {prob.expectedCommand && (
                <form
                  className="try-command-row"
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleCheckCommand(pIdx, prob.expectedCommand);
                  }}
                >
                  <span className="try-prompt" aria-hidden="true">
                    $
                  </span>
                  <input
                    type="text"
                    value={tryInputs[pIdx] || ''}
                    onChange={(e) => {
                      const val = e.target.value;
                      setTryInputs((prev) => ({ ...prev, [pIdx]: val }));
                      if (tryStatus[pIdx]) {
                        setTryStatus((prev) => ({ ...prev, [pIdx]: null }));
                      }
                    }}
                    placeholder={`Try command for ${title || commandSlug}...`}
                    aria-label={`Try command for challenge ${pIdx + 1}`}
                    className="try-input"
                    spellCheck={false}
                    autoCapitalize="off"
                    autoCorrect="off"
                  />
                  <button type="submit" className="ca-press try-check-btn">
                    Check
                  </button>
                </form>
              )}

              {checkState === 'match' && (
                <div className="try-feedback match ca-reveal" role="status">
                  &#10003; Matches reference command.
                </div>
              )}
              {checkState === 'mismatch' && (
                <div className="try-feedback mismatch ca-reveal" role="status">
                  Not an exact match &mdash; try another flag or step through Hint &rarr; Solution.
                </div>
              )}

              {/* Hint -> Solution Ladder Controls */}
              {(hasHint || prob.solutionHtml || prob.solutionCode) && (
                <div className="disclosure-actions items-center">
                  {hasHint && (
                    <button
                      type="button"
                      className={`ca-press disclosure-btn ${isHintOpen ? 'active' : ''}`}
                      onClick={() => handleToggleHint(pIdx)}
                      aria-expanded={isHintOpen}
                    >
                      1. {isHintOpen ? 'Hide Hint' : 'Reveal Hint'}
                    </button>
                  )}
                  {(prob.solutionHtml || prob.solutionCode) && (
                    <>
                      <button
                        type="button"
                        disabled={!solutionUnlocked}
                        className={`ca-press disclosure-btn solution ${isSolOpen ? 'active' : ''} disabled:opacity-45 disabled:cursor-not-allowed`}
                        onClick={() => handleToggleSolution(pIdx)}
                        aria-expanded={isSolOpen}
                        title={
                          solutionUnlocked
                            ? 'Toggle solution reference'
                            : 'Reveal Hint first to unlock Solution'
                        }
                      >
                        {hasHint ? '2. ' : ''}
                        {isSolOpen ? 'Hide Solution' : 'Reveal Solution'}
                      </button>
                      {!solutionUnlocked && (
                        <button
                          type="button"
                          onClick={() => {
                            setUnlockedHints((u) => ({ ...u, [pIdx]: true }));
                            setOpenSolutions((s) => ({ ...s, [pIdx]: true }));
                          }}
                          className="text-[12px] text-text-muted hover:text-accent-primary underline cursor-pointer ml-1"
                        >
                          Skip hint
                        </button>
                      )}
                    </>
                  )}
                </div>
              )}

              {hasHint && (
                <div className="ca-expand" data-open={isHintOpen ? 'true' : 'false'}>
                  <div className="ca-expand-inner">
                    <div className="disclosure-box hint-box">
                      <h3 className="box-title">Step 1 · Hint</h3>
                      <div
                        className="markdown-body content-scroll"
                        dangerouslySetInnerHTML={{ __html: prob.hintHtml }}
                      />
                    </div>
                  </div>
                </div>
              )}

              {(prob.solutionHtml || prob.solutionCode) && (
                <div className="ca-expand" data-open={isSolOpen ? 'true' : 'false'}>
                  <div className="ca-expand-inner">
                    <div className="disclosure-box solution-box flex flex-col gap-3">
                      <h3 className="box-title" style={{ marginBottom: 0 }}>
                        Step {hasHint ? '2' : '1'} · Terminal Solution Reference
                      </h3>
                      {prob.solutionCode ? (
                        <>
                          <TerminalBlock
                            code={prob.solutionCode}
                            language="bash"
                            title={`${title || commandSlug} — solution`}
                            highlightLines={[1]}
                          />
                          {prob.solutionProseHtml && (
                            <div
                              className="markdown-body content-scroll"
                              dangerouslySetInnerHTML={{ __html: prob.solutionProseHtml }}
                            />
                          )}
                        </>
                      ) : (
                        <div
                          className="markdown-body content-scroll"
                          dangerouslySetInnerHTML={{ __html: prob.solutionHtml }}
                        />
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Footer Navigation */}
      {(onPrev || onNext) && (
        <div className="card-footer-nav">
          <button
            type="button"
            className="ca-press nav-btn"
            disabled={selectedIndex === 0}
            onClick={() => {
              if (onPrev) onPrev();
              resetDisclosures();
            }}
          >
            &larr; Previous Problem
          </button>
          {totalCount !== undefined && (
            <span className="nav-counter">
              Problem {selectedIndex + 1} of {totalCount}
            </span>
          )}
          <button
            type="button"
            className="ca-press nav-btn"
            disabled={selectedIndex === totalCount - 1}
            onClick={() => {
              if (onNext) onNext();
              resetDisclosures();
            }}
          >
            Next Problem &rarr;
          </button>
        </div>
      )}

      <style jsx>{`
        .qa-practice-card {
          background-color: var(--bg-elevated);
          border: 1px solid var(--border-subtle);
          border-radius: 6px;
          padding: 24px;
          width: 100%;
          min-width: 0;
        }

        .solved-toggle-btn {
          padding: 6px 14px;
          font-size: 12.5px;
          font-weight: 500;
          border-radius: 4px;
          border: 1px solid var(--border-subtle);
          background-color: var(--bg-elevated);
          color: var(--text-muted);
          cursor: pointer;
          min-height: 44px;
          display: inline-flex;
          align-items: center;
          transition: all 0.15s ease;
        }

        .solved-toggle-btn:hover {
          color: var(--text-primary);
          border-color: var(--border-section);
          background-color: var(--bg-hover);
        }

        .solved-toggle-btn.is-solved {
          background-color: rgba(16, 185, 129, 0.12);
          color: var(--success);
          border-color: rgba(16, 185, 129, 0.35);
          font-weight: 600;
        }

        .section-label {
          font-size: 12px;
          font-weight: 600;
          text-transform: uppercase;
          letter-spacing: 0.05em;
          color: var(--text-muted);
          margin-bottom: 12px;
        }

        .content-scroll {
          font-size: 14px;
          line-height: 1.65;
          color: var(--text-secondary);
          overflow-x: auto;
          max-width: 100%;
        }

        .disclosure-actions {
          display: flex;
          gap: 10px;
          margin-top: 8px;
          flex-wrap: wrap;
        }

        .challenges-stack {
          display: flex;
          flex-direction: column;
          gap: 18px;
        }

        .challenge-block {
          background-color: var(--bg-canvas);
          border: 1px solid var(--border-subtle);
          border-radius: 6px;
          padding: 16px;
          display: flex;
          flex-direction: column;
          gap: 12px;
        }

        .challenge-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 8px;
        }

        .try-command-row {
          display: flex;
          align-items: center;
          gap: 8px;
          background-color: var(--bg-recessed);
          border: 1px solid var(--border-subtle);
          border-radius: 4px;
          padding: 4px 6px 4px 10px;
          margin-top: 4px;
        }

        .try-command-row:focus-within {
          border-color: var(--accent-primary);
        }

        .try-prompt {
          font-family: var(--font-mono);
          font-size: 13px;
          color: var(--accent-primary);
          user-select: none;
        }

        .try-input {
          flex: 1;
          min-width: 0;
          background: transparent;
          border: none;
          outline: none;
          color: var(--text-primary);
          font-family: var(--font-mono);
          font-size: 13px;
          min-height: 32px;
        }

        .try-input::placeholder {
          color: var(--text-muted);
        }

        .try-check-btn {
          appearance: none;
          -webkit-appearance: none;
          background-color: var(--bg-elevated);
          color: var(--text-secondary);
          border: 1px solid var(--border-subtle);
          border-radius: 4px;
          padding: 5px 12px;
          font-size: 12px;
          font-weight: 500;
          cursor: pointer;
          min-height: 32px;
          transition: all 0.15s ease;
        }

        .try-check-btn:hover {
          background-color: var(--bg-hover);
          color: var(--text-primary);
          border-color: var(--border-section);
        }

        .try-feedback {
          font-size: 12.5px;
          padding: 6px 10px;
          border-radius: 4px;
          border: 1px solid var(--border-subtle);
        }

        .try-feedback.match {
          color: var(--success);
          background-color: rgba(16, 185, 129, 0.1);
          border-color: rgba(16, 185, 129, 0.3);
        }

        .try-feedback.mismatch {
          color: var(--warning);
          background-color: var(--callout-warn-bg);
          border-color: var(--callout-warn-border);
        }

        .disclosure-btn {
          appearance: none;
          -webkit-appearance: none;
          padding: 6px 14px;
          font-size: 12.5px;
          font-weight: 500;
          border-radius: 4px;
          border: 1px solid var(--border-subtle);
          background-color: var(--bg-recessed);
          color: var(--text-secondary);
          cursor: pointer;
          min-height: 38px;
          display: inline-flex;
          align-items: center;
          transition: all 0.15s ease;
        }

        .disclosure-btn:hover:not(:disabled) {
          border-color: var(--border-section);
          background-color: var(--bg-hover);
          color: var(--text-primary);
        }

        .disclosure-btn.active {
          border-color: var(--tag-diff-med);
          color: var(--tag-diff-med);
          background-color: var(--tag-diff-bg);
        }

        .disclosure-btn.solution {
          border-color: var(--border-subtle);
          color: var(--accent-primary);
        }

        .disclosure-btn.solution.active {
          border-color: var(--accent-primary);
          background-color: var(--accent-bg);
        }

        .disclosure-box {
          background-color: var(--bg-recessed);
          border: 1px solid var(--border-subtle);
          border-radius: 6px;
          padding: 14px;
        }

        .hint-box {
          border-left: 3px solid var(--tag-diff-med);
        }

        .solution-box {
          border-left: 3px solid var(--accent-primary);
        }

        .box-title {
          font-size: 12px;
          font-weight: 600;
          text-transform: uppercase;
          letter-spacing: 0.05em;
          color: var(--text-muted);
          margin-bottom: 8px;
        }

        .card-footer-nav {
          display: flex;
          justify-content: space-between;
          align-items: center;
          border-top: 1px solid var(--border-subtle);
          padding-top: 20px;
          margin-top: 24px;
          gap: 12px;
          flex-wrap: wrap;
        }

        .nav-btn {
          padding: 8px 16px;
          font-size: 13px;
          font-weight: 500;
          border-radius: 4px;
          border: 1px solid var(--border-subtle);
          background-color: var(--bg-elevated);
          color: var(--text-primary);
          cursor: pointer;
          min-height: 44px;
          display: inline-flex;
          align-items: center;
          transition: all 0.15s ease;
        }

        .nav-btn:hover:not(:disabled) {
          border-color: var(--text-muted);
        }

        .nav-btn:disabled {
          opacity: 0.4;
          cursor: not-allowed;
        }

        .nav-counter {
          font-size: 13px;
          color: var(--text-muted);
        }

        @media (max-width: 768px) {
          .qa-practice-card {
            padding: 16px;
          }

          .card-footer-nav {
            flex-direction: column;
            gap: 12px;
            align-items: stretch;
          }

          .nav-btn {
            justify-content: center;
            width: 100%;
          }

          .nav-counter {
            text-align: center;
            order: -1;
          }
        }
      `}</style>
    </div>
  );
}
