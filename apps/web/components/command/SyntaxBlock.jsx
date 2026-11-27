'use client';
import { useState, useEffect, useCallback } from 'react';

export default function SyntaxBlock({ code, language = 'bash', isPrimary = false }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = useCallback(() => {
    try {
      navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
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

  return (
    <div
      style={{
        position: 'relative',
        width: '100%',
        backgroundColor: 'var(--bg-recessed)',
        border: '1px solid var(--border-subtle)',
        borderLeft: '3px solid var(--accent-primary)',
        borderRadius: '6px',
        padding: '16px',
        margin: 'var(--space-block) 0',
        fontFamily: 'var(--font-mono)',
        fontSize: '14px',
        overflowX: 'auto',
      }}
      className="syntax-block-container"
    >
      <pre style={{ margin: 0 }}>
        <code className={`language-${language}`} style={{ color: 'var(--text-primary)' }}>
          {code}
        </code>
      </pre>
      <button
        onClick={handleCopy}
        style={{
          position: 'absolute',
          right: '12px',
          top: '12px',
          backgroundColor: copied ? 'var(--accent-bg)' : 'var(--bg-elevated)',
          border: `1px solid ${copied ? 'var(--accent-primary)' : 'var(--border-subtle)'}`,
          borderRadius: '4px',
          color: copied ? 'var(--accent-primary)' : 'var(--text-muted)',
          fontSize: '12px',
          padding: '4px 8px',
          cursor: 'pointer',
          display: copied ? 'block' : 'none',
          transition: 'all 0.15s ease',
        }}
        className="copy-btn"
        title={isPrimary ? 'Copy syntax (c)' : 'Copy syntax'}
      >
        {copied ? 'Copied!' : 'Copy'}
      </button>
      <style jsx>{`
        .syntax-block-container:hover .copy-btn {
          display: block !important;
        }
        .copy-btn:hover {
          color: var(--text-primary);
          border-color: var(--text-muted);
        }
      `}</style>
    </div>
  );
}
