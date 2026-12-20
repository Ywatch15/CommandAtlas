'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { BREAK_FIX_LABS, validateLabCommand } from '@/data/breakFixLabs';
import './BreakFixLabs.css';

const STORAGE_KEY = 'commandatlas_break_fix_solved_v1';

export default function BreakFixLabs({ initialDomain = 'all' }) {
  const [selectedDomain, setSelectedDomain] = useState(initialDomain);
  const [activeLabId, setActiveLabId] = useState(BREAK_FIX_LABS[0]?.id || '');
  const [mode, setMode] = useState('type'); // 'type' | 'build'
  const [typedInput, setTypedInput] = useState('');
  const [selectedTokens, setSelectedTokens] = useState([]);
  const [hintsShown, setHintsShown] = useState(0);
  const [feedback, setFeedback] = useState(null); // { status: 'success' | 'error', message: string }
  const [solvedIds, setSolvedIds] = useState([]);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved) setSolvedIds(JSON.parse(saved));
    } catch {
      // Ignore storage access errors in private/restricted browsers
    }
  }, []);

  const domains = useMemo(() => {
    const unique = Array.from(new Set(BREAK_FIX_LABS.map((lab) => lab.domain)));
    return ['all', ...unique];
  }, []);

  const filteredLabs = useMemo(() => {
    if (selectedDomain === 'all') return BREAK_FIX_LABS;
    return BREAK_FIX_LABS.filter((lab) => lab.domain === selectedDomain);
  }, [selectedDomain]);

  const activeLab = useMemo(() => {
    return filteredLabs.find((lab) => lab.id === activeLabId) || filteredLabs[0] || null;
  }, [filteredLabs, activeLabId]);

  const resetDrillState = () => {
    setTypedInput('');
    setSelectedTokens([]);
    setHintsShown(0);
    setFeedback(null);
  };

  const handleSelectLab = (id) => {
    setActiveLabId(id);
    resetDrillState();
  };

  const handleDomainChange = (domain) => {
    setSelectedDomain(domain);
    const nextList =
      domain === 'all' ? BREAK_FIX_LABS : BREAK_FIX_LABS.filter((lab) => lab.domain === domain);
    if (nextList.length > 0) {
      setActiveLabId(nextList[0].id);
    }
    resetDrillState();
  };

  const markSolved = (id) => {
    setSolvedIds((prev) => {
      if (prev.includes(id)) return prev;
      const updated = [...prev, id];
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      } catch {
        // Ignore storage write errors
      }
      return updated;
    });
  };

  const handleCheck = (e) => {
    if (e) e.preventDefault();
    if (!activeLab) return;

    const candidate = mode === 'type' ? typedInput : selectedTokens.join(' ');

    if (!candidate.trim()) {
      setFeedback({
        status: 'error',
        message: 'Enter a command or assemble tokens before checking.',
      });
      return;
    }

    const isCorrect = validateLabCommand(activeLab, candidate);

    if (isCorrect) {
      markSolved(activeLab.id);
      setFeedback({
        status: 'success',
        message: 'Incident resolved. Check the root-cause note below.',
      });
    } else {
      setFeedback({
        status: 'error',
        message:
          'That command does not match the expected fix yet. Try another approach or reveal a hint.',
      });
    }
  };

  const handleTokenClick = (token, index) => {
    setSelectedTokens((prev) => [...prev, token]);
    setFeedback(null);
    // Keep track implicitly by appending; user can click assembled chips to remove
    return index;
  };

  const handleRemoveTokenAt = (removeIdx) => {
    setSelectedTokens((prev) => prev.filter((_, idx) => idx !== removeIdx));
    setFeedback(null);
  };

  const handleNextLab = () => {
    if (!activeLab || filteredLabs.length <= 1) return;
    const currentIndex = filteredLabs.findIndex((lab) => lab.id === activeLab.id);
    const nextLab = filteredLabs[(currentIndex + 1) % filteredLabs.length];
    handleSelectLab(nextLab.id);
  };

  const handleRevealHint = () => {
    if (!activeLab) return;
    setHintsShown((prev) => Math.min(prev + 1, activeLab.hints.length));
  };

  const solvedCount = solvedIds.length;
  const totalCount = BREAK_FIX_LABS.length;
  const progressPct = totalCount > 0 ? Math.round((solvedCount / totalCount) * 100) : 0;

  if (!activeLab) {
    return (
      <section className="bfl-root">
        <div className="bfl-empty">No Break &amp; Fix drills found for this filter.</div>
      </section>
    );
  }

  const isSolved = solvedIds.includes(activeLab.id);

  return (
    <section className="bfl-root" aria-label="Break and Fix Incident Labs">
      {/* Header */}
      <header className="bfl-header">
        <div>
          <p className="bfl-eyebrow">INTERACTIVE INCIDENT DRILLS</p>
          <h2 className="bfl-title">Break &amp; Fix Labs</h2>
        </div>

        <div className="bfl-progress-wrap">
          <div className="bfl-progress-label">
            <span>Resolved</span>
            <span className="bfl-accent-text">
              {solvedCount}/{totalCount} ({progressPct}%)
            </span>
          </div>
          <div className="bfl-progress-track">
            <div className="bfl-progress-fill" style={{ width: `${progressPct}%` }} />
          </div>
        </div>
      </header>

      {/* Domain Filters */}
      <div className="bfl-domain-bar" role="tablist" aria-label="Filter labs by domain">
        {domains.map((domain) => (
          <button
            key={domain}
            type="button"
            role="tab"
            aria-selected={selectedDomain === domain}
            className={`bfl-domain-pill ${selectedDomain === domain ? 'is-active' : ''}`}
            onClick={() => handleDomainChange(domain)}
          >
            {domain}
          </button>
        ))}
      </div>

      {/* Main Split Workspace */}
      <div className="bfl-grid">
        {/* Sidebar Drill List */}
        <aside className="bfl-sidebar" aria-label="Available drills">
          {filteredLabs.map((lab) => {
            const done = solvedIds.includes(lab.id);
            const active = lab.id === activeLab.id;
            return (
              <button
                key={lab.id}
                type="button"
                className={`bfl-lab-item ${active ? 'is-active' : ''} ${done ? 'is-solved' : ''}`}
                onClick={() => handleSelectLab(lab.id)}
              >
                <div className="bfl-lab-item-top">
                  <span className="bfl-badge">{lab.domain}</span>
                  <span className={`bfl-status-dot ${done ? 'is-done' : ''}`}>
                    {done ? 'FIXED' : lab.difficulty}
                  </span>
                </div>
                <span className="bfl-lab-item-title">{lab.title}</span>
              </button>
            );
          })}
        </aside>

        {/* Active Incident Console */}
        <div className="bfl-workspace">
          <div className="bfl-card-head">
            <div>
              <div className="bfl-meta-row">
                <span className="bfl-badge">{activeLab.domain}</span>
                <span className="bfl-badge bfl-badge-muted">{activeLab.difficulty}</span>
                {isSolved && <span className="bfl-badge bfl-badge-solved">Resolved</span>}
              </div>
              <h3 className="bfl-lab-title">{activeLab.title}</h3>
            </div>

            <Link href={activeLab.errorUrl} className="bfl-error-link">
              Open Error Decoder →
            </Link>
          </div>

          <p className="bfl-scenario">{activeLab.scenario}</p>

          <pre className="bfl-terminal" aria-label="Simulated error output">
            <code>{activeLab.terminalOutput}</code>
          </pre>

          <div className="bfl-prompt-box">
            <span className="bfl-prompt-label">Objective</span>
            <p className="bfl-prompt-text">{activeLab.prompt}</p>
          </div>

          {/* Mode Toggle */}
          <div className="bfl-mode-bar">
            <button
              type="button"
              className={`bfl-mode-btn ${mode === 'type' ? 'is-active' : ''}`}
              onClick={() => {
                setMode('type');
                setFeedback(null);
              }}
            >
              Type Command
            </button>
            <button
              type="button"
              className={`bfl-mode-btn ${mode === 'build' ? 'is-active' : ''}`}
              onClick={() => {
                setMode('build');
                setFeedback(null);
              }}
            >
              Build with Tokens
            </button>
          </div>

          {/* Answer Input Area */}
          <form onSubmit={handleCheck} className="bfl-answer-form">
            {mode === 'type' ? (
              <div className="bfl-input-row">
                <span className="bfl-shell-prefix">$</span>
                <input
                  type="text"
                  className="bfl-command-input"
                  value={typedInput}
                  onChange={(e) => {
                    setTypedInput(e.target.value);
                    setFeedback(null);
                  }}
                  placeholder="Type the fix command..."
                  autoComplete="off"
                  spellCheck="false"
                />
              </div>
            ) : (
              <div className="bfl-builder-area">
                <div className="bfl-assembled-bar">
                  <span className="bfl-shell-prefix">$</span>
                  {selectedTokens.length === 0 ? (
                    <span className="bfl-placeholder">
                      Click tokens below to assemble the command...
                    </span>
                  ) : (
                    <div className="bfl-token-list">
                      {selectedTokens.map((tok, idx) => (
                        <button
                          key={`${tok}-${idx}`}
                          type="button"
                          className="bfl-token bfl-token-selected"
                          onClick={() => handleRemoveTokenAt(idx)}
                          title="Click to remove"
                        >
                          {tok}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="bfl-token-bank">
                  {activeLab.tokenBank.map((tok, idx) => (
                    <button
                      key={`${tok}-${idx}`}
                      type="button"
                      className="bfl-token"
                      onClick={() => handleTokenClick(tok, idx)}
                    >
                      {tok}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="bfl-actions">
              <button type="submit" className="bfl-btn-primary">
                Check Fix
              </button>
              <button type="button" className="bfl-btn-secondary" onClick={resetDrillState}>
                Reset
              </button>
              <button
                type="button"
                className="bfl-btn-secondary"
                onClick={handleRevealHint}
                disabled={hintsShown >= activeLab.hints.length}
              >
                {hintsShown >= activeLab.hints.length
                  ? 'All Hints Shown'
                  : `Hint (${hintsShown}/${activeLab.hints.length})`}
              </button>
              <button type="button" className="bfl-btn-ghost" onClick={handleNextLab}>
                Next Drill →
              </button>
            </div>
          </form>

          {/* Progressive Hints */}
          {hintsShown > 0 && (
            <div className="bfl-hints">
              {activeLab.hints.slice(0, hintsShown).map((hint, idx) => (
                <div key={idx} className="bfl-hint-item">
                  <strong>Hint {idx + 1}:</strong> {hint}
                </div>
              ))}
            </div>
          )}

          {/* Feedback Banner */}
          {feedback && (
            <div
              className={`bfl-feedback ${
                feedback.status === 'success' ? 'is-success' : 'is-error'
              }`}
              role="status"
            >
              <p className="bfl-feedback-msg">{feedback.message}</p>
              {feedback.status === 'success' && (
                <div className="bfl-solution-box">
                  <p className="bfl-explanation">{activeLab.explanation}</p>
                  <code className="bfl-canonical">{activeLab.acceptedCommands[0]}</code>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
