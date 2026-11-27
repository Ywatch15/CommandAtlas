'use client';
import { useState, useEffect } from 'react';
import AppShell from '@/components/layout/AppShell.jsx';
import Link from 'next/link';
import { db } from '@/lib/db/index.js';
import { parseBodySections, extractCodeBlock, parseAndSanitizeMarkdown } from '@/lib/markdown.js';

const POPULAR_COMPARISONS = [
  { a: 'grep', b: 'awk', nameA: 'grep', nameB: 'awk', label: 'Pattern Search vs Field Processing' },
  {
    a: 'find',
    b: 'locate',
    nameA: 'find',
    nameB: 'locate',
    label: 'Live Tree Traversal vs Indexed Lookup',
  },
  { a: 'chmod', b: 'chown', nameA: 'chmod', nameB: 'chown', label: 'Permissions vs Ownership' },
  { a: 'ps', b: 'top', nameA: 'ps', nameB: 'top', label: 'Process Snapshot vs Live Monitor' },
  {
    a: 'curl',
    b: 'wget',
    nameA: 'curl',
    nameB: 'wget',
    label: 'API Requests vs Recursive Downloads',
  },
  {
    a: 'git-merge',
    b: 'git-rebase',
    nameA: 'git merge',
    nameB: 'git rebase',
    label: 'Merge Commits vs Linear History',
  },
];

export default function ComparePageClient({ staticAllCommands, staticAllCategories }) {
  const [allCommands, setAllCommands] = useState(staticAllCommands);
  const [allCategories, setAllCategories] = useState(staticAllCategories);
  const [slugA, setSlugA] = useState('');
  const [slugB, setSlugB] = useState('');

  useEffect(() => {
    async function loadLocal() {
      try {
        const localCmds = await db.commands.toArray();
        const localCats = await db.categories.toArray();
        if (localCmds.length > 0) setAllCommands(localCmds);
        if (localCats.length > 0) setAllCategories(localCats);
      } catch {
        /* fallback to static */
      }
    }
    loadLocal();
  }, []);

  const cmdA = slugA ? allCommands.find((c) => c.slug === slugA) : null;
  const cmdB = slugB ? allCommands.find((c) => c.slug === slugB) : null;
  const validSlugs = new Set(allCommands.map((c) => c.slug));
  const availablePresets = POPULAR_COMPARISONS.filter(
    (p) => validSlugs.has(p.a) && validSlugs.has(p.b)
  );

  const sidebarItems = allCategories.map((cat) => ({
    label: cat.frontmatter?.name || cat.name || cat.slug,
    href: `/category/${cat.slug}`,
  }));

  return (
    <AppShell sidebarItems={sidebarItems}>
      <div style={{ maxWidth: '900px', margin: '0 auto' }}>
        <h1
          style={{
            fontSize: '24px',
            fontWeight: 500,
            color: 'var(--text-primary)',
            marginBottom: '16px',
          }}
        >
          Compare Commands
        </h1>
        <p style={{ fontSize: '14px', color: 'var(--text-muted)', marginBottom: '24px' }}>
          Select two commands to compare side by side.
        </p>

        <div className="cmp-select-row">
          <select
            id="compare-select-a"
            value={slugA}
            onChange={(e) => setSlugA(e.target.value)}
            className="cmp-select"
            aria-label="First command"
          >
            <option value="">Select command...</option>
            {allCommands.map((cmd) => (
              <option key={cmd.slug} value={cmd.slug}>
                {cmd.frontmatter?.name || cmd.slug}
              </option>
            ))}
          </select>

          <span className="cmp-vs-badge">vs</span>

          <select
            id="compare-select-b"
            value={slugB}
            onChange={(e) => setSlugB(e.target.value)}
            className="cmp-select"
            aria-label="Second command"
          >
            <option value="">Select command...</option>
            {allCommands.map((cmd) => (
              <option key={cmd.slug} value={cmd.slug}>
                {cmd.frontmatter?.name || cmd.slug}
              </option>
            ))}
          </select>
        </div>

        {cmdA && cmdB && <CompareTable cmdA={cmdA} cmdB={cmdB} />}

        {!slugA && !slugB && availablePresets.length > 0 && (
          <section className="cmp-presets-section" aria-label="Popular Comparisons">
            <h2 className="cmp-presets-heading">Popular Comparisons</h2>
            <p className="cmp-presets-sub">
              Click any pair below to populate both selectors and compare flags, syntax, and use
              cases side by side.
            </p>
            <div className="cmp-presets-grid">
              {availablePresets.map((preset) => (
                <button
                  key={`${preset.a}-${preset.b}`}
                  type="button"
                  className="cmp-preset-card ca-spotlight-card"
                  onMouseMove={(e) => {
                    const rect = e.currentTarget.getBoundingClientRect();
                    e.currentTarget.style.setProperty(
                      '--spotlight-x',
                      `${e.clientX - rect.left}px`
                    );
                    e.currentTarget.style.setProperty('--spotlight-y', `${e.clientY - rect.top}px`);
                  }}
                  onClick={() => {
                    setSlugA(preset.a);
                    setSlugB(preset.b);
                  }}
                >
                  <div className="cmp-preset-pair">
                    <code className="cmp-preset-cmd">{preset.nameA || preset.a}</code>
                    <span className="cmp-preset-vs">vs</span>
                    <code className="cmp-preset-cmd">{preset.nameB || preset.b}</code>
                  </div>
                  <span className="cmp-preset-label">{preset.label}</span>
                </button>
              ))}
            </div>
          </section>
        )}

        {(slugA && !cmdA) || (slugB && !cmdB) ? (
          <p style={{ color: 'var(--danger)', fontSize: '14px' }}>
            One or both selected commands could not be found.
          </p>
        ) : null}
      </div>

      <style jsx>{`
        .cmp-select-row {
          display: grid;
          grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
          align-items: center;
          gap: 16px;
          max-width: 760px;
          width: 100%;
          margin-bottom: 32px;
        }

        .cmp-select {
          width: 100%;
          min-width: 0;
          height: 42px;
          padding: 0 36px 0 14px;
          background-color: var(--bg-elevated);
          color: var(--text-primary);
          border: 1px solid var(--border-subtle);
          border-radius: 8px;
          font-family: var(--font-sans);
          font-size: 14px;
          box-sizing: border-box;
          cursor: pointer;
          outline: none;
          appearance: none;
          -webkit-appearance: none;
          background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%239BA7B4' stroke-width='2.5'%3E%3Cpolyline points='6 9 12 15 18 9'%3E%3C/polyline%3E%3C/svg%3E");
          background-repeat: no-repeat;
          background-position: right 12px center;
          transition: border-color 0.15s ease;
        }

        .cmp-select:hover {
          border-color: var(--border-section);
        }

        .cmp-select:focus-visible {
          border-color: var(--accent-primary);
          outline: 2px solid var(--accent-primary);
          outline-offset: -1px;
        }

        .cmp-vs-badge {
          color: var(--text-muted);
          font-size: 13px;
          font-weight: 500;
          text-transform: uppercase;
          letter-spacing: 0.04em;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }

        .cmp-presets-section {
          max-width: 760px;
          margin-top: 28px;
          padding-top: 24px;
          border-top: 1px solid var(--border-subtle);
        }

        .cmp-presets-heading {
          font-size: 16px;
          font-weight: 500;
          color: var(--text-primary);
          margin: 0 0 6px 0;
        }

        .cmp-presets-sub {
          font-size: 13px;
          color: var(--text-secondary, var(--text-muted));
          margin: 0 0 18px 0;
        }

        .cmp-presets-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 12px;
        }

        .cmp-preset-card {
          appearance: none;
          -webkit-appearance: none;
          text-align: left;
          background-color: var(--bg-elevated);
          border: 1px solid var(--border-subtle);
          border-radius: 8px;
          padding: 14px 16px;
          display: flex;
          flex-direction: column;
          gap: 8px;
          cursor: pointer;
          min-height: 44px;
          transition:
            border-color 0.15s ease,
            background-color 0.15s ease;
        }

        .cmp-preset-card:hover {
          background-color: var(--bg-hover);
          border-color: var(--border-section);
        }

        .cmp-preset-card:focus-visible {
          outline: 2px solid var(--accent-primary);
          outline-offset: 1px;
        }

        .cmp-preset-pair {
          display: flex;
          align-items: center;
          gap: 8px;
          flex-wrap: wrap;
        }

        .cmp-preset-cmd {
          font-family: var(--font-mono);
          font-size: 13.5px;
          font-weight: 500;
          color: var(--accent-primary);
          background-color: var(--bg-recessed);
          border: 1px solid var(--border-subtle);
          border-radius: 4px;
          padding: 2px 7px;
        }

        .cmp-preset-vs {
          font-size: 11px;
          color: var(--text-muted);
          text-transform: uppercase;
        }

        .cmp-preset-label {
          font-size: 12.5px;
          color: var(--text-secondary, var(--text-muted));
          line-height: 1.4;
        }

        @media (max-width: 640px) {
          .cmp-select-row {
            grid-template-columns: 1fr;
            gap: 12px;
          }

          .cmp-vs-badge {
            margin: 2px auto;
          }

          .cmp-presets-grid {
            grid-template-columns: 1fr;
          }
        }
      `}</style>
    </AppShell>
  );
}

function field(cmd, key) {
  const fm = cmd?.frontmatter || {};
  const val = fm[key];
  if (val === undefined || val === null) return '—';
  if (Array.isArray(val)) return val.length > 0 ? val.join(', ') : '—';
  return String(val);
}

function CompareTable({ cmdA, cmdB }) {
  const sectionsA = parseBodySections(cmdA.body || '');
  const sectionsB = parseBodySections(cmdB.body || '');
  const syntaxA = extractCodeBlock(sectionsA['Syntax'] || '');
  const syntaxB = extractCodeBlock(sectionsB['Syntax'] || '');

  const rows = [
    { label: 'Category', a: field(cmdA, 'category'), b: field(cmdB, 'category') },
    { label: 'Difficulty', a: field(cmdA, 'difficulty'), b: field(cmdB, 'difficulty') },
    { label: 'Supported OS', a: field(cmdA, 'supportedOS'), b: field(cmdB, 'supportedOS') },
    {
      label: 'Supported Shells',
      a: field(cmdA, 'supportedShells'),
      b: field(cmdB, 'supportedShells'),
    },
    { label: 'Syntax', a: syntaxA || '—', b: syntaxB || '—', mono: true },
    {
      label: 'What is it?',
      a: sectionsA['What is it?'] || '—',
      b: sectionsB['What is it?'] || '—',
      isMarkdown: true,
    },
    {
      label: 'Why does it exist?',
      a: sectionsA['Why does it exist?'] || '—',
      b: sectionsB['Why does it exist?'] || '—',
      isMarkdown: true,
    },
    {
      label: 'When NOT to use',
      a: sectionsA['When should it NOT be used?'] || '—',
      b: sectionsB['When should it NOT be used?'] || '—',
      isMarkdown: true,
    },
  ];

  const cellStyle = {
    padding: '10px 14px',
    fontSize: '14px',
    color: 'var(--text-primary)',
    borderBottom: '1px solid var(--border-subtle)',
    verticalAlign: 'top',
    lineHeight: 1.5,
  };

  const labelStyle = {
    ...cellStyle,
    color: 'var(--text-muted)',
    fontWeight: 500,
    width: '140px',
    whiteSpace: 'nowrap',
  };

  return (
    <>
      {/* Desktop Side-by-side Table (> 640px) */}
      <div className="cmp-table-desktop">
        <table
          style={{
            width: '100%',
            borderCollapse: 'collapse',
            backgroundColor: 'var(--bg-surface)',
            borderRadius: '4px',
            border: '1px solid var(--border-subtle)',
          }}
        >
          <thead>
            <tr>
              <th style={{ ...labelStyle, borderBottom: '2px solid var(--border-subtle)' }}></th>
              <th
                style={{
                  ...cellStyle,
                  fontWeight: 500,
                  borderBottom: '2px solid var(--border-subtle)',
                }}
              >
                <Link
                  href={`/command/${cmdA.slug}`}
                  style={{ color: 'var(--accent)', textDecoration: 'none' }}
                >
                  {cmdA.frontmatter?.name || cmdA.slug}
                </Link>
              </th>
              <th
                style={{
                  ...cellStyle,
                  fontWeight: 500,
                  borderBottom: '2px solid var(--border-subtle)',
                }}
              >
                <Link
                  href={`/command/${cmdB.slug}`}
                  style={{ color: 'var(--accent)', textDecoration: 'none' }}
                >
                  {cmdB.frontmatter?.name || cmdB.slug}
                </Link>
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.label}>
                <td style={labelStyle}>{row.label}</td>
                <td
                  style={{
                    ...cellStyle,
                    fontFamily: row.mono ? 'var(--font-mono, monospace)' : 'inherit',
                    fontSize: row.mono ? '13px' : '14px',
                  }}
                >
                  {row.isMarkdown && row.a !== '—' ? (
                    <div
                      className="cmp-md"
                      dangerouslySetInnerHTML={{
                        __html: parseAndSanitizeMarkdown(row.a),
                      }}
                    />
                  ) : (
                    row.a
                  )}
                </td>
                <td
                  style={{
                    ...cellStyle,
                    fontFamily: row.mono ? 'var(--font-mono, monospace)' : 'inherit',
                    fontSize: row.mono ? '13px' : '14px',
                  }}
                >
                  {row.isMarkdown && row.b !== '—' ? (
                    <div
                      className="cmp-md"
                      dangerouslySetInnerHTML={{
                        __html: parseAndSanitizeMarkdown(row.b),
                      }}
                    />
                  ) : (
                    row.b
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile Stacked Cards (<= 640px) */}
      <div className="cmp-cards-mobile">
        {rows.map((row) => (
          <div key={row.label} className="cmp-mobile-card">
            <h3 className="cmp-mobile-label">{row.label}</h3>
            <div className="cmp-mobile-col">
              <span className="cmp-mobile-cmd-name">{cmdA.frontmatter?.name || cmdA.slug}</span>
              {row.isMarkdown && row.a !== '—' ? (
                <div
                  className="cmp-md"
                  dangerouslySetInnerHTML={{
                    __html: parseAndSanitizeMarkdown(row.a),
                  }}
                />
              ) : (
                <div className={row.mono ? 'cmp-mono' : ''}>{row.a}</div>
              )}
            </div>
            <div className="cmp-mobile-col">
              <span className="cmp-mobile-cmd-name">{cmdB.frontmatter?.name || cmdB.slug}</span>
              {row.isMarkdown && row.b !== '—' ? (
                <div
                  className="cmp-md"
                  dangerouslySetInnerHTML={{
                    __html: parseAndSanitizeMarkdown(row.b),
                  }}
                />
              ) : (
                <div className={row.mono ? 'cmp-mono' : ''}>{row.b}</div>
              )}
            </div>
          </div>
        ))}
      </div>

      <style jsx global>{`
        .cmp-table-desktop {
          display: block;
        }
        .cmp-cards-mobile {
          display: none;
          flex-direction: column;
          gap: 16px;
        }

        .cmp-mobile-card {
          background-color: var(--bg-surface);
          border: 1px solid var(--border-subtle);
          border-radius: 6px;
          padding: 16px;
          display: flex;
          flex-direction: column;
          gap: 12px;
        }

        .cmp-mobile-label {
          font-size: 13px;
          font-weight: 600;
          text-transform: uppercase;
          letter-spacing: 0.05em;
          color: var(--text-muted);
          margin: 0 0 4px 0;
          border-bottom: 1px solid var(--border-subtle);
          padding-bottom: 8px;
        }

        .cmp-mobile-col {
          display: flex;
          flex-direction: column;
          gap: 4px;
        }

        .cmp-mobile-cmd-name {
          font-size: 12px;
          font-weight: 600;
          color: var(--accent);
          font-family: var(--font-mono, monospace);
        }

        .cmp-mono {
          font-family: var(--font-mono, monospace);
          font-size: 13px;
        }

        .cmp-md p {
          margin: 0 0 8px 0;
        }
        .cmp-md p:last-child {
          margin: 0;
        }
        .cmp-md ul,
        .cmp-md ol {
          margin: 4px 0 8px 16px;
          padding: 0;
        }
        .cmp-md li {
          margin-bottom: 4px;
        }
        .cmp-md code {
          font-family: var(--font-mono, monospace);
          background-color: var(--bg-base);
          padding: 2px 4px;
          border-radius: 3px;
          font-size: 13px;
        }
        .cmp-md strong,
        .cmp-md b {
          color: var(--text-primary);
          font-weight: 600;
        }

        @media (max-width: 640px) {
          .cmp-table-desktop {
            display: none;
          }
          .cmp-cards-mobile {
            display: flex;
          }
        }
      `}</style>
    </>
  );
}
