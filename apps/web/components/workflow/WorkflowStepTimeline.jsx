'use client';
import { useState } from 'react';
import Link from 'next/link';
import Card from '@/components/ui/Card.jsx';
import Chip from '@/components/ui/Chip.jsx';
import TerminalBlock from '@/components/ui/TerminalBlock.jsx';
import { parseAndSanitizeMarkdown } from '@/lib/markdown.js';

/**
 * Vertical timeline with connected step nodes and expandable (.ca-expand 0fr->1fr)
 * TerminalBlock + step rationale cards.
 */
export default function WorkflowStepTimeline({ steps = [] }) {
  const [expandedSteps, setExpandedSteps] = useState(() => new Set([0]));

  if (!steps || !Array.isArray(steps) || steps.length === 0) return null;

  const toggleStep = (idx) => {
    setExpandedSteps((prev) => {
      const next = new Set(prev);
      if (next.has(idx)) next.delete(idx);
      else next.add(idx);
      return next;
    });
  };

  const expandAll = () => {
    setExpandedSteps(new Set(steps.map((_, idx) => idx)));
  };

  const collapseAll = () => {
    setExpandedSteps(new Set());
  };

  return (
    <section aria-label="Workflow execution steps" className="my-2">
      <div className="flex items-center justify-between gap-3 mb-5">
        <h2 className="font-display text-[20px] font-medium text-text-primary">
          Execution Timeline
        </h2>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={expandAll}
            className="ca-press min-h-[36px] px-3 py-1 rounded-[var(--radius-sm)] bg-recessed border border-border-subtle hover:bg-hover hover:border-border-section text-[12.5px] font-medium text-text-secondary hover:text-accent-primary cursor-pointer"
          >
            Expand All
          </button>
          <button
            type="button"
            onClick={collapseAll}
            className="ca-press min-h-[36px] px-3 py-1 rounded-[var(--radius-sm)] bg-recessed border border-border-subtle hover:bg-hover hover:border-border-section text-[12.5px] font-medium text-text-secondary hover:text-accent-primary cursor-pointer"
          >
            Collapse All
          </button>
        </div>
      </div>

      <ol className="relative flex flex-col gap-5 list-none m-0 p-0">
        {steps.map((step, idx) => {
          const isOpen = expandedSteps.has(idx);
          const isLast = idx === steps.length - 1;
          const panelId = `wf-step-panel-${idx}`;

          return (
            <li key={idx} className="relative pl-10 sm:pl-12">
              {/* Vertical connector line between connected nodes */}
              {!isLast && (
                <span
                  aria-hidden="true"
                  className="absolute left-[14px] sm:left-[15px] top-8 bottom-[-20px] w-[2px] bg-gradient-to-b from-accent-primary/60 via-border-section to-border-subtle"
                />
              )}

              {/* Timeline Node */}
              <span
                aria-hidden="true"
                className={`absolute left-0 top-3.5 w-[30px] h-[30px] sm:w-[32px] sm:h-[32px] rounded-full flex items-center justify-center font-mono text-[12.5px] font-semibold border transition-colors duration-fast ${
                  isOpen
                    ? 'bg-gradient-accent text-recessed border-transparent shadow-[0_0_0_4px_rgba(56,189,248,0.12)]'
                    : 'bg-elevated text-text-primary border-border-section'
                }`}
              >
                {idx + 1}
              </span>

              <Card className={`overflow-hidden ${isOpen ? 'border-border-section' : ''}`}>
                <div
                  role="button"
                  tabIndex={0}
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                  onClick={() => toggleStep(idx)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      toggleStep(idx);
                    }
                  }}
                  className="w-full min-h-[44px] p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 cursor-pointer hover:bg-hover/50 transition-colors duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent-primary"
                >
                  <div className="flex items-start gap-2.5 min-w-0 flex-1">
                    <svg
                      width="14"
                      height="14"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.5"
                      aria-hidden="true"
                      className="shrink-0 text-text-muted mt-1 transition-transform duration-fast"
                      style={{ transform: isOpen ? 'rotate(90deg)' : 'rotate(0deg)' }}
                    >
                      <polyline points="9 18 15 12 9 6" />
                    </svg>
                    <div className="min-w-0 flex-1">
                      <div className="font-display text-[15px] font-medium text-text-primary leading-snug break-words">
                        {step.title || `Step ${idx + 1}: ${step.command}`}
                      </div>
                      {step.note && (
                        <p className="text-[13px] text-text-secondary leading-relaxed mt-1 mb-0 break-words">
                          {step.note}
                        </p>
                      )}
                    </div>
                  </div>

                  {step.command && (
                    <div className="pl-6 sm:pl-0 shrink-0" onClick={(e) => e.stopPropagation()}>
                      <Chip href={`/command/${step.command}`} mono>
                        $ {step.command}
                      </Chip>
                    </div>
                  )}
                </div>

                <div id={panelId} className="ca-expand" data-open={isOpen ? 'true' : 'false'}>
                  <div className="ca-expand-inner">
                    <div className="px-4 pb-4 pt-3 border-t border-border-subtle flex flex-col gap-3">
                      {step.code && (
                        <TerminalBlock
                          code={step.code}
                          language={step.language || 'bash'}
                          title={`Step ${idx + 1} — ${step.command || 'shell'}`}
                          highlightLines={[1]}
                        />
                      )}
                      {step.detailsMarkdown && (
                        <div
                          className="markdown-body max-w-[72ch]"
                          dangerouslySetInnerHTML={{
                            __html: parseAndSanitizeMarkdown(step.detailsMarkdown),
                          }}
                        />
                      )}
                      {step.command && (
                        <div>
                          <Link
                            href={`/command/${step.command}`}
                            className="text-[12.5px] font-medium text-accent-primary hover:underline"
                          >
                            Open {step.command} reference &rarr;
                          </Link>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </Card>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
