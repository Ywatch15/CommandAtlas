'use client';
import { useState, useEffect, useCallback } from 'react';

/**
 * Tokenizes one shell line for terminal syntax colors:
 * - comment (# ...) -> text-muted
 * - command head -> accent-primary
 * - flags (-f / --flag) -> warning (amber)
 * - quoted strings / arguments -> success (green)
 * - pipes & chain operators -> monochrome high-contrast (text-secondary)
 */
function tokenizeShellLine(line) {
  const commentIdx = (() => {
    let quote = null;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if ((ch === '"' || ch === "'") && line[i - 1] !== '\\') {
        quote = quote === ch ? null : quote || ch;
      } else if (ch === '#' && !quote && (i === 0 || /\s/.test(line[i - 1]))) {
        return i;
      }
    }
    return -1;
  })();

  const codePart = commentIdx >= 0 ? line.slice(0, commentIdx) : line;
  const commentPart = commentIdx >= 0 ? line.slice(commentIdx) : '';

  const tokens = [];
  const regex = /("[^"]*"|'[^']*'|\|\||&&|\||;|>>?|<|\S+|\s+)/g;
  let match;
  let expectCmd = true;

  while ((match = regex.exec(codePart)) !== null) {
    const text = match[0];
    if (/^\s+$/.test(text)) {
      tokens.push({ text, kind: 'space' });
      continue;
    }

    if (/^(\|\||&&|\||;)$/.test(text)) {
      tokens.push({ text, kind: 'operator' });
      expectCmd = true;
      continue;
    }

    if (/^(>>?|<|\d+>&\d+)$/.test(text)) {
      tokens.push({ text, kind: 'operator' });
      continue;
    }

    if (
      (text.startsWith('"') && text.endsWith('"')) ||
      (text.startsWith("'") && text.endsWith("'"))
    ) {
      tokens.push({ text, kind: 'string' });
      expectCmd = false;
      continue;
    }

    if (text.startsWith('-')) {
      tokens.push({ text, kind: 'flag' });
      expectCmd = false;
      continue;
    }

    if (expectCmd) {
      if (/^[A-Za-z_][A-Za-z0-9_]*=/.test(text)) {
        tokens.push({ text, kind: 'string' });
      } else {
        tokens.push({ text, kind: 'command' });
        expectCmd = text === 'sudo' || text === 'xargs' || text === 'env';
      }
      continue;
    }

    tokens.push({ text, kind: 'arg' });
  }

  if (commentPart) {
    tokens.push({ text: commentPart, kind: 'comment' });
  }
  return tokens;
}

const TOKEN_CLASSES = {
  command: 'text-accent-primary font-medium',
  flag: 'text-warning',
  string: 'text-success',
  arg: 'text-text-primary',
  operator: 'text-text-secondary font-medium',
  comment: 'text-text-muted italic',
  space: '',
};

const EMPTY_HIGHLIGHT_LINES = [];

/**
 * TerminalBlock primitive with window chrome, traffic dots, language label,
 * copy button (plus 'c' shortcut listener when isPrimary), and syntax highlighting.
 */
export default function TerminalBlock({
  code = '',
  language = 'bash',
  title = '',
  isPrimary = false,
  highlightLines = EMPTY_HIGHLIGHT_LINES,
  className = '',
}) {
  const [copied, setCopied] = useState(false);
  const highlightKey = Array.isArray(highlightLines) ? highlightLines.join(',') : '';
  const [pinnedLines, setPinnedLines] = useState(() => new Set(highlightLines));

  useEffect(() => {
    const nextLines = highlightKey
      ? highlightKey.split(',').map((n) => Number(n))
      : EMPTY_HIGHLIGHT_LINES;
    setPinnedLines(new Set(nextLines));
  }, [highlightKey]);

  const toggleLineHighlight = (lineNumber) => {
    setPinnedLines((prev) => {
      const next = new Set(prev);
      if (next.has(lineNumber)) next.delete(lineNumber);
      else next.add(lineNumber);
      return next;
    });
  };

  const handleCopy = useCallback(() => {
    if (!code) return;
    try {
      navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API may fail in non-secure contexts
    }
  }, [code]);

  useEffect(() => {
    if (!isPrimary) return undefined;
    const onShortcutCopy = () => handleCopy();
    window.addEventListener('commandatlas:copy-primary-syntax', onShortcutCopy);
    return () => window.removeEventListener('commandatlas:copy-primary-syntax', onShortcutCopy);
  }, [isPrimary, handleCopy]);

  const lines = String(code || '')
    .replace(/\r\n/g, '\n')
    .split('\n');

  return (
    <div
      className={`rounded-lg border border-border-subtle bg-recessed overflow-hidden shadow-[inset_0_1px_0_var(--surface-hi)] ${className}`}
    >
      {/* Window Title Bar */}
      <div className="flex items-center justify-between gap-3 px-3.5 py-2 bg-elevated/80 border-b border-border-subtle">
        <div className="flex items-center gap-2 min-w-0">
          <div className="flex items-center gap-1.5 shrink-0" aria-hidden="true">
            <span className="w-2.5 h-2.5 rounded-full bg-danger/75" />
            <span className="w-2.5 h-2.5 rounded-full bg-warning/75" />
            <span className="w-2.5 h-2.5 rounded-full bg-success/75" />
          </div>
          {title && (
            <span className="text-[12px] font-mono text-text-secondary truncate ml-1">{title}</span>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="text-[11px] font-mono uppercase tracking-wider text-text-muted px-1.5 py-0.5 rounded bg-recessed border border-border-subtle">
            {language}
          </span>
          <button
            type="button"
            onClick={handleCopy}
            title={isPrimary ? 'Copy command (c)' : 'Copy command'}
            className={`ca-press inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-[11.5px] font-medium border cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary ${
              copied
                ? 'bg-accent-bg border-accent-primary text-accent-primary'
                : 'bg-surface border-border-subtle text-text-secondary hover:bg-hover hover:text-text-primary hover:border-border-section'
            }`}
          >
            {copied ? (
              <svg
                width="12"
                height="12"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
                className="ca-reveal"
              >
                <polyline points="20 6 9 17 4 12" />
              </svg>
            ) : (
              <svg
                width="12"
                height="12"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
              </svg>
            )}
            <span>{copied ? 'Copied' : 'Copy'}</span>
          </button>
        </div>
      </div>

      {/* Code Content */}
      <pre
        tabIndex={0}
        className="m-0 py-3.5 overflow-x-auto font-mono text-[13.5px] leading-[1.6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary"
      >
        <code className={`language-${language} block`}>
          {lines.map((line, lineIdx) => {
            const lineNum = lineIdx + 1;
            const isHighlighted = pinnedLines.has(lineNum);
            return (
              <div
                key={lineIdx}
                onClick={() => (lines.length > 1 ? toggleLineHighlight(lineNum) : undefined)}
                title={lines.length > 1 ? 'Click to toggle line highlight' : undefined}
                className={`whitespace-pre px-4 border-l-2 transition-colors duration-fast ${
                  lines.length > 1 ? 'cursor-pointer hover:bg-white/[0.03]' : ''
                } ${
                  isHighlighted
                    ? 'border-accent-primary bg-accent-primary/10'
                    : 'border-transparent'
                }`}
              >
                {lines.length > 1 && (
                  <span
                    aria-hidden="true"
                    className={`inline-block w-6 mr-3 text-right select-none text-[11.5px] ${
                      isHighlighted ? 'text-accent-primary font-semibold' : 'text-text-muted/60'
                    }`}
                  >
                    {lineNum}
                  </span>
                )}
                {tokenizeShellLine(line).map((tok, tokIdx) => (
                  <span key={tokIdx} className={TOKEN_CLASSES[tok.kind] || ''}>
                    {tok.text}
                  </span>
                ))}
                {line.length === 0 ? '\u00A0' : null}
              </div>
            );
          })}
        </code>
      </pre>
    </div>
  );
}
