'use client';
import { useState, useEffect, useRef } from 'react';
import AppShell from '@/components/layout/AppShell.jsx';
import PathProgressBar from '@/components/learning/PathProgressBar.jsx';
import InteractiveLabVisualizer from '@/components/learning/InteractiveLabVisualizer.jsx';
import EmptyState from '@/components/common/EmptyState.jsx';
import { evaluateSandboxCommand } from '@/lib/learningSandbox.js';
import Link from 'next/link';
import { db } from '@/lib/db/index.js';
import { triggerSync } from '@/lib/db/sync.js';

export default function LearnPathClient({ pathSlug, pathData, staticAllCategories }) {
  const [completedSteps, setCompletedSteps] = useState(new Set());
  const [activeStepIndex, setActiveStepIndex] = useState(0);
  const [sandboxInput, setSandboxInput] = useState(pathData?.steps?.[0]?.sandboxCommand || '');
  const [sandboxOutput, setSandboxOutput] = useState(null);
  const [labStatus, setLabStatus] = useState('idle');
  const [unlockedSteps, setUnlockedSteps] = useState(() => new Set());
  const sandboxTimerRef = useRef(null);

  const currentStepCommand = pathData?.steps?.[activeStepIndex]?.sandboxCommand || '';

  useEffect(() => {
    if (sandboxTimerRef.current) {
      clearTimeout(sandboxTimerRef.current);
      sandboxTimerRef.current = null;
    }
    setSandboxInput(currentStepCommand);
    setSandboxOutput(null);
    setLabStatus('idle');
  }, [activeStepIndex, currentStepCommand]);

  useEffect(() => {
    return () => {
      if (sandboxTimerRef.current) {
        clearTimeout(sandboxTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const stepParam = parseInt(new URLSearchParams(window.location.search).get('step') || '', 10);
      const maxIdx = Math.max(0, (pathData?.steps?.length || 1) - 1);
      if (Number.isInteger(stepParam) && stepParam >= 0 && stepParam <= maxIdx) {
        setActiveStepIndex(stepParam);
      }
    }
  }, [pathData?.steps?.length]);

  useEffect(() => {
    let active = true;
    async function loadProgress() {
      try {
        const records = await db.progressLocal.where('pathSlug').equals(pathSlug).toArray();
        if (active) {
          const completed = new Set(records.map((r) => r.stepIndex));
          setCompletedSteps(completed);
        }
      } catch {
        // Default empty state
      }
    }
    loadProgress();
    return () => {
      active = false;
    };
  }, [pathSlug]);

  async function toggleStep(stepIndex) {
    const next = new Set(completedSteps);
    const key = `${pathSlug}:${stepIndex}`;

    if (next.has(stepIndex)) {
      next.delete(stepIndex);
      try {
        await db.progressLocal.delete(key);
      } catch {
        /* fallback */
      }
    } else {
      next.add(stepIndex);
      try {
        await db.progressLocal.put({
          key,
          pathSlug,
          stepIndex,
          completedAt: new Date().toISOString(),
          pendingSync: true,
        });
      } catch {
        /* fallback */
      }
    }

    setCompletedSteps(next);
    triggerSync();
  }

  const sidebarItems = (staticAllCategories || []).map((cat) => ({
    label: cat.frontmatter?.name || cat.name || cat.slug,
    href: `/category/${cat.slug}`,
  }));

  const steps = pathData?.steps || [];
  const activeStep = steps[activeStepIndex] || null;
  const isCurrentDone = completedSteps.has(activeStepIndex);
  const difficulty = pathData?.difficulty || 'beginner';
  const isStepUnlocked = isCurrentDone || unlockedSteps.has(activeStepIndex);
  const effectiveLabStatus = isCurrentDone && labStatus === 'idle' ? 'completed' : labStatus;
  const cmdRef = activeStep?.commandRef || activeStep?.commandSlug;

  let nextIncompleteIndex = -1;
  for (let i = 0; i < steps.length; i += 1) {
    if (!completedSteps.has(i)) {
      nextIncompleteIndex = i;
      break;
    }
  }

  const handleRunSandbox = (e) => {
    if (e) e.preventDefault();
    if (!activeStep || labStatus === 'running') return;

    if (sandboxTimerRef.current) {
      clearTimeout(sandboxTimerRef.current);
      sandboxTimerRef.current = null;
    }

    const result = evaluateSandboxCommand(sandboxInput, activeStep);
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const delayMs = prefersReducedMotion ? 0 : 350;

    setLabStatus('running');
    setSandboxOutput(null);

    sandboxTimerRef.current = setTimeout(() => {
      sandboxTimerRef.current = null;
      setSandboxOutput({ isSuccess: result.isSuccess, text: result.output });
      setLabStatus(result.isSuccess ? 'completed' : 'idle');
      if (result.isSuccess) {
        setUnlockedSteps((prev) => {
          const next = new Set(prev);
          next.add(activeStepIndex);
          return next;
        });
      }
    }, delayMs);
  };

  const handleResetSandbox = () => {
    if (sandboxTimerRef.current) {
      clearTimeout(sandboxTimerRef.current);
      sandboxTimerRef.current = null;
    }
    setSandboxInput(activeStep?.sandboxCommand || '');
    setSandboxOutput(null);
    setLabStatus('idle');
  };

  if (!pathData) {
    return (
      <AppShell sidebarItems={sidebarItems}>
        <div className="w-full max-w-[720px] mx-auto py-8">
          <EmptyState
            variant="error"
            title="Learning path not found"
            message={`The curriculum "${pathSlug}" could not be found.`}
            actionLabel="All Curriculums"
            href="/learning"
            secondaryActionLabel="Return Home"
            secondaryHref="/"
          />
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell sidebarItems={sidebarItems}>
      <div style={{ maxWidth: '1080px', margin: '0 auto' }}>
        {/* Header Section */}
        <div className="path-detail-header">
          <div>
            <div
              style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '6px' }}
            >
              <Link href="/learning" className="back-link">
                &larr; All Curriculums
              </Link>
              <span style={{ color: 'var(--border-subtle)' }}>|</span>
              <span className="path-cat-label">{pathData?.category || 'Curriculum'}</span>
              <span className={`badge-difficulty difficulty-${difficulty}`}>{difficulty}</span>
            </div>
            <h1 className="path-main-title">{pathData?.title || pathSlug}</h1>
            <p className="path-main-desc">{pathData?.description}</p>
          </div>

          <div className="header-progress-wrap flex flex-col gap-2">
            <PathProgressBar completedCount={completedSteps.size} totalCount={steps.length} />
            {nextIncompleteIndex >= 0 && nextIncompleteIndex !== activeStepIndex && (
              <button
                type="button"
                onClick={() => setActiveStepIndex(nextIncompleteIndex)}
                className="ca-press ca-btn-primary min-h-[40px] px-3.5 py-1.5 rounded-[var(--radius-sm)] text-[13px] font-medium cursor-pointer self-end"
              >
                Continue (Step {nextIncompleteIndex + 1}) &rarr;
              </button>
            )}
          </div>
        </div>

        {/* Step Navigation & Content Workspace */}
        <div className="path-workspace">
          {/* Left Connected Roadmap Timeline */}
          <div className="step-rail">
            <div className="rail-header">Roadmap ({steps.length} Steps)</div>
            <ol className="relative flex flex-col gap-2 list-none m-0 p-0">
              {steps.map((step, idx) => {
                const isDone = completedSteps.has(idx);
                const isActive = idx === activeStepIndex;
                const isLast = idx === steps.length - 1;
                return (
                  <li key={idx} className="relative">
                    {!isLast && (
                      <span
                        aria-hidden="true"
                        className={`absolute left-[21px] top-[34px] bottom-[-10px] w-[2px] z-0 ${
                          isDone ? 'bg-success/60' : 'bg-border-subtle'
                        }`}
                      />
                    )}
                    <button
                      type="button"
                      className={`ca-press relative z-10 step-rail-btn ${
                        isActive ? 'active' : ''
                      } ${isDone ? 'done' : ''}`}
                      onClick={() => setActiveStepIndex(idx)}
                      aria-current={isActive ? 'step' : undefined}
                    >
                      <span className={`step-badge ${isActive && !isDone ? 'ca-pulse-node' : ''}`}>
                        {isDone ? '✓' : idx + 1}
                      </span>
                      <span className="step-title-text">{step.title}</span>
                    </button>
                  </li>
                );
              })}
            </ol>
          </div>

          {/* Main Active Step Content */}
          {activeStep && (
            <div className="step-main-card">
              <div className="step-card-header">
                <div>
                  <span className="step-number-tag">
                    Step {activeStepIndex + 1} of {steps.length}
                  </span>
                  <h2 className="active-step-title">{activeStep.title}</h2>
                </div>

                <div className="step-action-wrap">
                  <button
                    type="button"
                    className={`toggle-complete-btn ${isCurrentDone ? 'completed' : ''}`}
                    onClick={() => toggleStep(activeStepIndex)}
                    disabled={!isStepUnlocked}
                    title={
                      !isStepUnlocked
                        ? 'Run the lab command below to unlock completion'
                        : isCurrentDone
                          ? 'Unmark step'
                          : 'Mark step complete'
                    }
                  >
                    {isCurrentDone ? '✓ Completed' : 'Mark Step Complete'}
                  </button>
                  {!isStepUnlocked && (
                    <span className="step-lock-hint">Run lab command to unlock</span>
                  )}
                </div>
              </div>

              <div className="step-card-body">
                <p className="step-description">{activeStep.description}</p>

                <InteractiveLabVisualizer
                  diagramType={pathData?.diagramType}
                  diagramState={activeStep.diagramState}
                  labStatus={effectiveLabStatus}
                />

                <div className="lab-sandbox-card">
                  <div className="sandbox-header">
                    <span className="box-label" style={{ marginBottom: 0 }}>
                      Interactive Command Sandbox
                    </span>
                    <span className="sandbox-target-hint">
                      Target: <code>{activeStep.sandboxCommand}</code>
                    </span>
                  </div>

                  <form onSubmit={handleRunSandbox} className="sandbox-form">
                    <div className="sandbox-input-wrap">
                      <span className="sandbox-prompt" aria-hidden="true">
                        $
                      </span>
                      <input
                        type="text"
                        className="sandbox-input"
                        value={sandboxInput}
                        onChange={(e) => setSandboxInput(e.target.value)}
                        placeholder={activeStep.sandboxCommand}
                        aria-label="Lab command input"
                        spellCheck={false}
                        autoComplete="off"
                      />
                    </div>
                    <div className="sandbox-btn-group">
                      <button
                        type="submit"
                        className="sandbox-run-btn"
                        disabled={labStatus === 'running'}
                      >
                        {labStatus === 'running' ? 'Running...' : 'Run Command'}
                      </button>
                      <button
                        type="button"
                        className="sandbox-reset-btn"
                        onClick={handleResetSandbox}
                      >
                        Reset
                      </button>
                    </div>
                  </form>

                  {sandboxOutput && (
                    <pre
                      className={`sandbox-output ${sandboxOutput.isSuccess ? 'success' : 'error'}`}
                      aria-live="polite"
                    >
                      {sandboxOutput.text}
                    </pre>
                  )}
                </div>

                {cmdRef && (
                  <div className="command-ref-box">
                    <span className="box-label">Associated Command Reference</span>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        flexWrap: 'wrap',
                        gap: '12px',
                      }}
                    >
                      <code className="cmd-code-name">{cmdRef}</code>
                      <Link href={`/command/${cmdRef}`} className="open-cmd-btn">
                        Open Command Documentation &rarr;
                      </Link>
                    </div>
                  </div>
                )}
              </div>

              {/* Bottom Step Prev/Next Controls */}
              <div className="step-card-footer">
                <button
                  type="button"
                  className="step-nav-btn"
                  disabled={activeStepIndex === 0}
                  onClick={() => setActiveStepIndex((prev) => Math.max(0, prev - 1))}
                >
                  &larr; Previous Step
                </button>

                <span className="step-counter-text">
                  {completedSteps.size} of {steps.length} Steps Completed
                </span>

                <button
                  type="button"
                  className="step-nav-btn"
                  disabled={activeStepIndex === steps.length - 1}
                  onClick={() => setActiveStepIndex((prev) => Math.min(steps.length - 1, prev + 1))}
                >
                  Next Step &rarr;
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      <style jsx>{`
        .path-detail-header {
          display: flex;
          justify-content: space-between;
          align-items: flex-end;
          gap: 24px;
          margin-bottom: 28px;
          padding-bottom: 20px;
          border-bottom: 1px solid var(--border-subtle);
        }

        :global(.back-link) {
          font-size: 12px;
          color: var(--accent) !important;
          text-decoration: none !important;
          font-weight: 500;
        }

        :global(.back-link:hover) {
          text-decoration: underline !important;
        }

        .path-cat-label {
          font-size: 11px;
          font-weight: 600;
          text-transform: uppercase;
          color: var(--text-muted);
        }

        .path-main-title {
          font-size: 26px;
          font-weight: 600;
          color: var(--text-primary);
          margin-top: 4px;
          margin-bottom: 6px;
        }

        .path-main-desc {
          font-size: 14px;
          color: var(--text-muted);
          margin: 0;
        }

        .header-progress-wrap {
          min-width: 240px;
          flex-shrink: 0;
        }

        .path-workspace {
          display: flex;
          gap: 24px;
          align-items: flex-start;
        }

        .step-rail {
          width: 260px;
          background-color: var(--bg-surface);
          border: 1px solid var(--border-subtle);
          border-radius: 6px;
          padding: 12px;
          flex-shrink: 0;
        }

        .rail-header {
          font-size: 11px;
          font-weight: 600;
          text-transform: uppercase;
          letter-spacing: 0.05em;
          color: var(--text-muted);
          padding-bottom: 8px;
          margin-bottom: 8px;
          border-bottom: 1px solid var(--border-subtle);
        }

        .rail-steps-list {
          display: flex;
          flex-direction: column;
          gap: 4px;
        }

        .step-rail-btn {
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 8px 10px;
          border-radius: 4px;
          background: transparent;
          border: 1px solid transparent;
          color: var(--text-muted);
          font-size: 13px;
          text-align: left;
          cursor: pointer;
          transition: all 0.15s ease;
        }

        .step-rail-btn:hover {
          background-color: var(--bg-elevated);
          color: var(--text-primary);
        }

        .step-rail-btn.active {
          background-color: var(--bg-elevated);
          color: var(--text-primary);
          border-color: var(--border-subtle);
          font-weight: 600;
        }

        .step-badge {
          width: 20px;
          height: 20px;
          border-radius: 50%;
          background-color: var(--bg-base);
          border: 1px solid var(--border-subtle);
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 10px;
          font-weight: 600;
          flex-shrink: 0;
        }

        .step-rail-btn.done .step-badge {
          background-color: var(--success);
          color: var(--accent-foreground);
          border-color: var(--success);
        }

        .step-title-text {
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        .step-main-card {
          flex: 1;
          min-width: 0;
          background-color: var(--bg-surface);
          border: 1px solid var(--border-subtle);
          border-radius: 6px;
          padding: 24px;
        }

        .step-card-header {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          gap: 16px;
          padding-bottom: 16px;
          margin-bottom: 20px;
          border-bottom: 1px solid var(--border-subtle);
        }

        .step-number-tag {
          font-size: 11px;
          font-weight: 600;
          text-transform: uppercase;
          letter-spacing: 0.05em;
          color: var(--accent);
        }

        .active-step-title {
          font-size: 20px;
          font-weight: 600;
          color: var(--text-primary);
          margin-top: 4px;
          margin-bottom: 0;
        }

        .step-action-wrap {
          display: flex;
          flex-direction: column;
          align-items: flex-end;
          gap: 4px;
        }
        .step-lock-hint {
          font-size: 11px;
          color: var(--text-muted);
        }
        .toggle-complete-btn {
          appearance: none;
          font-size: 12px;
          font-weight: 600;
          padding: 6px 14px;
          border-radius: 6px;
          background-color: var(--bg-elevated);
          border: 1px solid var(--border-subtle);
          color: var(--text-primary);
          cursor: pointer;
          transition: all 0.15s ease;
          white-space: nowrap;
        }
        .toggle-complete-btn:disabled {
          opacity: 0.45;
          cursor: not-allowed;
        }
        .lab-sandbox-card {
          background-color: var(--bg-recessed);
          border: 1px solid var(--border-subtle);
          border-radius: 8px;
          padding: 16px;
          margin-bottom: 20px;
          display: flex;
          flex-direction: column;
          gap: 12px;
        }
        .sandbox-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          flex-wrap: wrap;
          gap: 8px;
        }
        .sandbox-target-hint {
          font-size: 12px;
          color: var(--text-muted);
        }
        .sandbox-target-hint code {
          font-family: var(--font-mono);
          color: var(--accent-primary);
          background-color: var(--accent-bg);
          padding: 2px 6px;
          border-radius: 4px;
        }
        .sandbox-form {
          display: flex;
          gap: 10px;
          align-items: stretch;
          flex-wrap: wrap;
        }
        .sandbox-input-wrap {
          flex: 1 1 280px;
          display: flex;
          align-items: center;
          gap: 8px;
          background-color: var(--bg-canvas);
          border: 1px solid var(--border-section);
          border-radius: 6px;
          padding: 0 12px;
          transition: border-color 0.15s ease;
        }
        .sandbox-input-wrap:focus-within {
          border-color: var(--accent-primary);
        }
        .sandbox-prompt {
          font-family: var(--font-mono);
          font-size: 13px;
          font-weight: 700;
          color: var(--accent-primary);
        }
        .sandbox-input {
          flex: 1;
          min-width: 0;
          background: transparent;
          border: none;
          outline: none;
          color: var(--text-primary);
          font-family: var(--font-mono);
          font-size: 13px;
          padding: 10px 0;
        }
        .sandbox-btn-group {
          display: flex;
          gap: 8px;
        }
        .sandbox-run-btn {
          appearance: none;
          background-color: var(--accent-bg);
          border: 1px solid var(--accent-primary);
          color: var(--accent-primary);
          font-size: 12px;
          font-weight: 600;
          padding: 8px 16px;
          border-radius: 6px;
          cursor: pointer;
          transition:
            background-color 0.15s ease,
            color 0.15s ease;
          white-space: nowrap;
        }
        .sandbox-run-btn:hover:not(:disabled) {
          background-color: var(--accent-primary);
          color: var(--bg-recessed);
        }
        .sandbox-run-btn:disabled {
          opacity: 0.6;
          cursor: wait;
        }
        .sandbox-reset-btn {
          appearance: none;
          background-color: var(--bg-elevated);
          border: 1px solid var(--border-subtle);
          color: var(--text-secondary);
          font-size: 12px;
          font-weight: 500;
          padding: 8px 12px;
          border-radius: 6px;
          cursor: pointer;
          transition: all 0.15s ease;
        }
        .sandbox-reset-btn:hover {
          background-color: var(--bg-hover);
          color: var(--text-primary);
        }
        .sandbox-output {
          margin: 0;
          padding: 12px 14px;
          border-radius: 6px;
          background-color: var(--bg-canvas);
          border: 1px solid var(--border-subtle);
          font-family: var(--font-mono);
          font-size: 12.5px;
          line-height: 1.55;
          color: var(--text-primary);
          overflow-x: auto;
          white-space: pre-wrap;
        }
        .sandbox-output.success {
          border-color: var(--success);
        }
        .sandbox-output.error {
          border-color: var(--danger);
          color: var(--danger);
        }
        @media (max-width: 768px) {
          .step-action-wrap {
            align-items: flex-start;
          }
          .toggle-complete-btn,
          .sandbox-run-btn,
          .sandbox-reset-btn {
            min-height: 44px;
          }
        }

        .toggle-complete-btn:hover {
          background-color: var(--border-subtle);
        }

        .toggle-complete-btn.completed {
          background-color: var(--success);
          color: var(--accent-foreground);
          border-color: var(--success);
        }

        .step-card-body {
          margin-bottom: 24px;
        }

        .step-description {
          font-size: 15px;
          line-height: 1.6;
          color: var(--text-primary);
          margin: 0 0 20px 0;
        }

        .command-ref-box {
          background-color: var(--bg-base);
          border: 1px solid var(--border-subtle);
          border-radius: 6px;
          padding: 16px;
        }

        .box-label {
          font-size: 11px;
          font-weight: 600;
          text-transform: uppercase;
          letter-spacing: 0.05em;
          color: var(--text-muted);
          display: block;
          margin-bottom: 8px;
        }

        .cmd-code-name {
          font-size: 14px;
          font-family: var(--font-mono, monospace);
          font-weight: 600;
          color: var(--accent);
        }

        :global(.open-cmd-btn) {
          font-size: 13px;
          font-weight: 500;
          color: var(--accent) !important;
          text-decoration: none !important;
        }

        :global(.open-cmd-btn:hover) {
          text-decoration: underline !important;
        }

        .step-card-footer {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding-top: 16px;
          border-top: 1px solid var(--border-subtle);
        }

        .step-nav-btn {
          font-size: 13px;
          font-weight: 500;
          padding: 6px 14px;
          border-radius: 4px;
          background-color: var(--bg-elevated);
          border: 1px solid var(--border-subtle);
          color: var(--text-primary);
          cursor: pointer;
        }

        .step-nav-btn:disabled {
          opacity: 0.4;
          cursor: not-allowed;
        }

        .step-counter-text {
          font-size: 12px;
          color: var(--text-muted);
        }

        .badge-difficulty {
          font-size: 11px;
          font-weight: 600;
          text-transform: uppercase;
          padding: 2px 6px;
          border-radius: 3px;
        }

        .difficulty-beginner {
          background-color: rgba(16, 185, 129, 0.15);
          color: var(--success);
        }

        .difficulty-intermediate {
          background-color: var(--callout-warn-bg);
          color: var(--warning);
        }

        .difficulty-advanced {
          background-color: var(--callout-danger-bg);
          color: var(--danger);
        }

        @media (max-width: 768px) {
          .path-detail-header {
            flex-direction: column;
            align-items: flex-start;
          }

          .path-workspace {
            flex-direction: column;
          }

          .step-rail {
            width: 100%;
          }

          .step-main-card {
            padding: 16px;
          }

          .step-card-header {
            flex-direction: column;
            align-items: stretch;
            gap: 12px;
          }

          .step-card-footer {
            flex-direction: column;
            gap: 12px;
            align-items: stretch;
          }

          .toggle-complete-btn,
          .step-nav-btn {
            min-height: 44px;
            display: inline-flex;
            align-items: center;
            justify-content: center;
          }
        }
      `}</style>
    </AppShell>
  );
}
