'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import Card from '@/components/ui/Card.jsx';
import Badge from '@/components/ui/Badge.jsx';
import Callout from '@/components/ui/Callout.jsx';
import {
  assembleCommand,
  decodeBuilderHash,
  encodeBuilderHash,
} from '@commandatlas/shared/commandBuilder.js';
import { buildCommandLookup, deconstructOneLiner } from '@/lib/explain/deconstructor.js';

function getTokenStyle(tok, isActive) {
  let color = 'var(--text-primary)';
  if (tok.kind === 'base') color = 'var(--accent)';
  else if (tok.kind === 'flag') color = 'var(--warning)';
  else if (tok.kind === 'value' || tok.kind === 'argument') color = 'var(--success)';

  return {
    color,
    backgroundColor: isActive ? 'rgba(163, 230, 53, 0.18)' : 'transparent',
    borderColor: isActive ? 'var(--accent)' : 'transparent',
  };
}

export default function CommandBuilderPanel({ builder, commandRecord = null, compact = false }) {
  const [values, setValues] = useState(() => builder?.presets?.[0]?.values || {});
  const [hoveredTokenIdx, setHoveredTokenIdx] = useState(null);
  const [dangerConfirmed, setDangerConfirmed] = useState(false);
  const [copied, setCopied] = useState(false);
  const [sharedCopied, setSharedCopied] = useState(false);

  // Hydrate URL hash state (#b=...) on mount when present
  useEffect(() => {
    if (typeof window === 'undefined' || !builder) return;
    const decoded = decodeBuilderHash(window.location.hash, builder);
    if (decoded && Object.keys(decoded).length > 0) {
      setValues(decoded);
    }
  }, [builder]);

  const assembled = useMemo(() => assembleCommand(builder, values), [builder, values]);

  // Reuse Explain page's deconstructor + command lookup for token explanations
  const explainLookup = useMemo(() => {
    return buildCommandLookup(commandRecord ? [commandRecord] : []);
  }, [commandRecord]);

  const explainAnalysis = useMemo(() => {
    return deconstructOneLiner(assembled.command, explainLookup);
  }, [assembled.command, explainLookup]);

  const explainTokenByText = useMemo(() => {
    const map = new Map();
    for (const stage of explainAnalysis?.stages || []) {
      for (const tok of stage.tokens || []) {
        map.set(tok.text, tok);
      }
    }
    return map;
  }, [explainAnalysis]);

  const groupedOptions = useMemo(() => {
    const groups = new Map();
    for (const opt of builder?.options || []) {
      const g = opt.group || 'Options';
      if (!groups.has(g)) groups.set(g, []);
      groups.get(g).push(opt);
    }
    return Array.from(groups.entries());
  }, [builder]);

  const optionById = useMemo(() => {
    const map = new Map();
    for (const o of builder?.options || []) map.set(o.id, o);
    for (const a of builder?.arguments || []) map.set(a.id, a);
    return map;
  }, [builder]);

  const activeToken =
    hoveredTokenIdx !== null && assembled.tokens[hoveredTokenIdx]
      ? assembled.tokens[hoveredTokenIdx]
      : null;

  const highlightedOptionIds = useMemo(() => {
    if (!activeToken) return new Set();
    return new Set(
      Array.isArray(activeToken.optionIds)
        ? activeToken.optionIds
        : activeToken.optionId
          ? [activeToken.optionId]
          : []
    );
  }, [activeToken]);

  const activeExplanation = useMemo(() => {
    if (!activeToken) return null;
    const ids = Array.from(highlightedOptionIds);
    const builderExplains = ids
      .map((id) => optionById.get(id))
      .filter(Boolean)
      .map((item) => `${item.flag || item.long || item.label}: ${item.explain}`);
    const deconstructTok = explainTokenByText.get(activeToken.text);
    return {
      text: activeToken.text,
      kind: activeToken.kind,
      details:
        builderExplains.length > 0
          ? builderExplains.join(' · ')
          : deconstructTok?.explanation || `Token (${activeToken.kind})`,
    };
  }, [activeToken, highlightedOptionIds, optionById, explainTokenByText]);

  const hasDanger = assembled.activeDangers.length > 0;

  const toggleOption = (opt) => {
    setDangerConfirmed(false);
    setValues((prev) => {
      const next = { ...prev };
      if (opt.takesValue) {
        next[opt.id] = prev[opt.id] ? '' : opt.valuePlaceholder || '';
      } else {
        next[opt.id] = !prev[opt.id];
      }
      return next;
    });
  };

  const setOptionValue = (id, val) => {
    setDangerConfirmed(false);
    setValues((prev) => ({ ...prev, [id]: val }));
  };

  const applyPreset = (preset) => {
    setDangerConfirmed(false);
    setValues({ ...(preset.values || {}) });
  };

  const handleCopy = async () => {
    if (hasDanger && !dangerConfirmed) {
      setDangerConfirmed(true);
      return;
    }
    try {
      await navigator.clipboard.writeText(assembled.command);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleShare = async () => {
    const hash = encodeBuilderHash(assembled.values);
    if (typeof window !== 'undefined') {
      window.history.replaceState(null, '', `${window.location.pathname}${hash}`);
      try {
        await navigator.clipboard.writeText(window.location.href);
        setSharedCopied(true);
        setTimeout(() => setSharedCopied(false), 1800);
      } catch {
        setSharedCopied(true);
        setTimeout(() => setSharedCopied(false), 1800);
      }
    }
  };

  if (!builder) return null;

  return (
    <div className="flex flex-col gap-5" data-testid="ca-command-builder">
      {/* Presets */}
      {Array.isArray(builder.presets) && builder.presets.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11.5px] font-mono uppercase tracking-wider text-text-muted">
            Presets:
          </span>
          {builder.presets.map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => applyPreset(preset)}
              className="ca-press px-3 py-1 rounded-full border border-border-section bg-elevated text-[12.5px] text-text-secondary hover:text-text-primary hover:border-accent-primary/60 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary"
            >
              {preset.label}
            </button>
          ))}
        </div>
      )}

      {/* Safety Banner + Output Frame (sticky on mobile above options; tab order starts at output) */}
      <div className="sticky bottom-2 z-20 lg:static flex flex-col gap-3">
        {builder.safety && (
          <Callout variant="warning" title="Safety Note">
            {builder.safety}
          </Callout>
        )}

        {hasDanger && (
          <Callout variant="danger" title="Destructive Option Selected">
            <ul className="m-0 pl-4 text-[13px]">
              {assembled.activeDangers.map((d) => (
                <li key={d.id}>
                  <strong>{d.label}:</strong> {d.danger}
                </li>
              ))}
            </ul>
          </Callout>
        )}

        <Card className="p-4 border-border-section bg-recessed" data-testid="ca-builder-output">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3 pb-2 border-b border-border-subtle">
            <div className="flex items-center gap-2">
              <span className="font-mono text-[11px] uppercase tracking-wider text-accent-primary">
                Assembled Command
              </span>
              {compact && (
                <Link
                  href={`/build/${builder.command}`}
                  className="text-[11.5px] font-mono text-text-muted hover:text-accent-primary"
                >
                  Open full builder &rarr;
                </Link>
              )}
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleShare}
                className="ca-press px-2.5 py-1 rounded-[var(--radius-sm)] border border-border-subtle bg-elevated text-[12px] font-mono text-text-secondary hover:text-text-primary cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary"
              >
                {sharedCopied ? '✓ Link copied' : 'Share this build'}
              </button>
              <button
                type="button"
                onClick={handleCopy}
                data-testid="ca-builder-copy-btn"
                className={`ca-press px-3 py-1 rounded-[var(--radius-sm)] text-[12px] font-mono font-semibold cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary ${
                  hasDanger && !dangerConfirmed
                    ? 'bg-danger/20 border border-danger/60 text-danger'
                    : 'bg-accent-primary text-black border border-accent-primary'
                }`}
              >
                {copied
                  ? '✓ Copied'
                  : hasDanger && !dangerConfirmed
                    ? 'Confirm Danger to Copy'
                    : 'Copy'}
              </button>
            </div>
          </div>

          {/* Highlighted Token View */}
          <div
            className="font-mono text-[14px] leading-relaxed flex flex-wrap items-center gap-1.5 py-1 overflow-x-auto"
            aria-label="Color-coded command tokens"
          >
            {assembled.tokens.map((tok, idx) => {
              const isActive = hoveredTokenIdx === idx;
              return (
                <button
                  key={`${tok.text}-${idx}`}
                  type="button"
                  onMouseEnter={() => setHoveredTokenIdx(idx)}
                  onMouseLeave={() => setHoveredTokenIdx(null)}
                  onFocus={() => setHoveredTokenIdx(idx)}
                  onBlur={() => setHoveredTokenIdx(null)}
                  onClick={() => setHoveredTokenIdx(isActive ? null : idx)}
                  style={getTokenStyle(tok, isActive)}
                  className="px-1.5 py-0.5 rounded border font-mono text-[14px] cursor-pointer transition-colors duration-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary"
                  data-testid={`ca-builder-token-${idx}`}
                >
                  {tok.text}
                </button>
              );
            })}
          </div>

          {/* Token Explanation Bar */}
          {activeExplanation && (
            <div
              className="mt-2 px-2.5 py-1.5 rounded bg-elevated border border-accent-primary/40 text-[12.5px] text-text-secondary"
              data-testid="ca-builder-token-explain"
              role="status"
            >
              <code className="font-mono text-accent-primary mr-1.5">{activeExplanation.text}</code>
              {activeExplanation.details}
            </div>
          )}

          {/* Plain-language sentence */}
          <p className="mt-3 mb-0 text-[13px] text-text-secondary">{assembled.plainSentence}</p>

          {assembled.appliedRequires.length > 0 && (
            <p className="mt-2 mb-0 text-[12px] font-mono text-accent-primary">
              Auto-selected dependencies:{' '}
              {assembled.appliedRequires
                .map((r) => `${r.requiredLabel} (for ${r.fromLabel})`)
                .join(', ')}
            </p>
          )}
        </Card>
      </div>

      {/* Arguments + Option Groups */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Positional Arguments */}
        {Array.isArray(builder.arguments) && builder.arguments.length > 0 && (
          <Card className="p-4 flex flex-col gap-3">
            <h3 className="text-[12px] font-semibold uppercase tracking-wider text-text-muted m-0">
              Arguments
            </h3>
            {[...builder.arguments]
              .sort((a, b) => (a.position ?? 0) - (b.position ?? 0))
              .map((arg) => {
                const isHighlighted = highlightedOptionIds.has(arg.id);
                return (
                  <div
                    key={arg.id}
                    data-highlighted={isHighlighted ? 'true' : 'false'}
                    className={`p-2.5 rounded-[var(--radius-sm)] border ${
                      isHighlighted
                        ? 'border-accent-primary bg-accent-primary/10'
                        : 'border-border-subtle bg-recessed'
                    }`}
                  >
                    <label
                      htmlFor={`ca-arg-${arg.id}`}
                      className="block text-[13px] font-medium text-text-primary mb-1"
                    >
                      {arg.label}{' '}
                      {arg.required && (
                        <span className="text-[11px] font-mono text-accent-primary">*required</span>
                      )}
                    </label>
                    <input
                      id={`ca-arg-${arg.id}`}
                      type="text"
                      value={assembled.values[arg.id] || ''}
                      placeholder={arg.placeholder || ''}
                      onChange={(e) => setOptionValue(arg.id, e.target.value)}
                      className="w-full rounded-[var(--radius-sm)] border border-border-section bg-elevated px-2.5 py-1.5 font-mono text-[13px] text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary"
                    />
                    <p className="text-[12px] text-text-muted mt-1 mb-0">{arg.explain}</p>
                  </div>
                );
              })}
          </Card>
        )}

        {/* Option Groups */}
        {groupedOptions.map(([groupName, opts]) => (
          <Card key={groupName} className="p-4 flex flex-col gap-2.5">
            <h3 className="text-[12px] font-semibold uppercase tracking-wider text-text-muted m-0">
              {groupName}
            </h3>
            {opts.map((opt) => {
              const disabledReason = assembled.disabledByConflict[opt.id] || '';
              const isChecked = Boolean(assembled.values[opt.id]);
              const isHighlighted = highlightedOptionIds.has(opt.id);

              return (
                <div
                  key={opt.id}
                  data-highlighted={isHighlighted ? 'true' : 'false'}
                  data-option-id={opt.id}
                  title={disabledReason || undefined}
                  className={`p-2.5 rounded-[var(--radius-sm)] border transition-colors ${
                    disabledReason
                      ? 'border-border-subtle bg-recessed/60'
                      : isHighlighted
                        ? 'border-accent-primary bg-accent-primary/10'
                        : 'border-border-subtle bg-recessed'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <label className="flex items-start gap-2.5 cursor-pointer flex-1">
                      <input
                        type="checkbox"
                        checked={isChecked}
                        disabled={Boolean(disabledReason)}
                        onChange={() => toggleOption(opt)}
                        className="mt-0.5 accent-[var(--accent)]"
                      />
                      <span className="text-[13px] text-text-primary">
                        <code className="font-mono text-accent-primary mr-1.5">
                          {opt.flag || opt.long}
                        </code>
                        {opt.label}
                        {opt.danger && (
                          <Badge variant="danger" className="ml-2">
                            Danger
                          </Badge>
                        )}
                      </span>
                    </label>
                  </div>

                  {opt.takesValue && isChecked && !disabledReason && (
                    <div className="mt-2 pl-6">
                      <label htmlFor={`ca-opt-val-${opt.id}`} className="sr-only">
                        {opt.valueLabel || opt.label}
                      </label>
                      <input
                        id={`ca-opt-val-${opt.id}`}
                        type="text"
                        value={
                          typeof assembled.values[opt.id] === 'string'
                            ? assembled.values[opt.id]
                            : ''
                        }
                        placeholder={opt.valuePlaceholder || ''}
                        onChange={(e) => setOptionValue(opt.id, e.target.value)}
                        className="w-full rounded-[var(--radius-sm)] border border-border-section bg-elevated px-2.5 py-1 font-mono text-[12.5px] text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary"
                      />
                    </div>
                  )}

                  <p
                    className={`text-[12px] mt-1 mb-0 pl-6 ${
                      disabledReason ? 'text-text-secondary' : 'text-text-muted'
                    }`}
                  >
                    {disabledReason ? disabledReason : opt.explain}
                  </p>
                </div>
              );
            })}
          </Card>
        ))}
      </div>
    </div>
  );
}
