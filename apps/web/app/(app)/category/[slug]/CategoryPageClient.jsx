'use client';
import { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import AppShell from '@/components/layout/AppShell.jsx';
import CommandCard from '@/components/command/CommandCard.jsx';
import { useIndexedDBCategory } from '@/lib/db/hooks.js';
import { extractCommandSummary } from '@/lib/markdown.js';
import { useGlobalKeybindings, nextWrappedIndex } from '@/lib/hooks/useGlobalKeybindings.js';

const CLOUD_PROVIDERS = [
  { id: 'aws', label: 'AWS' },
  { id: 'azure', label: 'Azure' },
  { id: 'gcp', label: 'GCP' },
];

export default function CategoryPageClient({
  slug,
  staticCategory,
  staticCommands,
  staticAllCategories,
}) {
  const router = useRouter();
  const { category, commands, allCategories } = useIndexedDBCategory(
    slug,
    staticCategory,
    staticCommands,
    staticAllCategories
  );
  const [selectedIndex, setSelectedIndex] = useState(-1);

  const orderedCommands = useMemo(() => {
    const list = commands || [];
    if (slug !== 'cloud-cli') return list;

    const grouped = [];
    for (const provider of CLOUD_PROVIDERS) {
      for (const cmd of list) {
        const tags = (cmd.frontmatter?.tags || cmd.tags || []).map((t) => String(t).toLowerCase());
        if (tags.includes(provider.id)) grouped.push(cmd);
      }
    }
    for (const cmd of list) {
      const tags = (cmd.frontmatter?.tags || cmd.tags || []).map((t) => String(t).toLowerCase());
      if (!tags.includes('aws') && !tags.includes('azure') && !tags.includes('gcp')) {
        grouped.push(cmd);
      }
    }
    return grouped;
  }, [commands, slug]);

  const selectedSlug =
    selectedIndex >= 0 && selectedIndex < orderedCommands.length
      ? orderedCommands[selectedIndex].slug
      : null;

  useGlobalKeybindings({
    isEnabled: orderedCommands.length > 0,
    onNavNext: () => {
      if (document.querySelector('[role="dialog"]')) return;
      setSelectedIndex((prev) => nextWrappedIndex(prev, 1, orderedCommands.length));
    },
    onNavPrev: () => {
      if (document.querySelector('[role="dialog"]')) return;
      setSelectedIndex((prev) => nextWrappedIndex(prev, -1, orderedCommands.length));
    },
  });

  useEffect(() => {
    setSelectedIndex(-1);
  }, [slug]);

  useEffect(() => {
    if (!selectedSlug) return;
    const cardEl = document.querySelector(`[data-command-slug="${selectedSlug}"]`);
    if (cardEl && typeof cardEl.scrollIntoView === 'function') {
      cardEl.scrollIntoView({ block: 'nearest' });
    }
  }, [selectedSlug]);

  useEffect(() => {
    if (!selectedSlug) return undefined;
    const handleEnter = (e) => {
      if (e.key !== 'Enter') return;
      if (document.querySelector('[role="dialog"]')) return;
      const tag = (document.activeElement?.tagName || '').toUpperCase();
      if (['INPUT', 'TEXTAREA', 'SELECT', 'A', 'BUTTON'].includes(tag)) return;
      e.preventDefault();
      router.push(`/command/${selectedSlug}`);
    };
    window.addEventListener('keydown', handleEnter);
    return () => window.removeEventListener('keydown', handleEnter);
  }, [selectedSlug, router]);

  const sidebarItems = (allCategories || []).map((cat) => ({
    label: cat.frontmatter?.name || cat.name || cat.slug,
    href: `/category/${cat.slug}`,
    active: cat.slug === slug,
  }));

  if (!category) {
    return (
      <AppShell sidebarItems={sidebarItems}>
        <div style={{ color: 'var(--text-muted)' }}>Category not found</div>
      </AppShell>
    );
  }

  const categoryName = category.frontmatter?.name || category.name || slug;
  const categoryDesc = category.frontmatter?.description || category.description || '';
  const cmdList = commands || [];

  const renderCommandCard = (cmd) => (
    <CommandCard
      key={cmd.slug}
      slug={cmd.slug}
      name={cmd.frontmatter?.name || cmd.name || cmd.slug}
      summary={extractCommandSummary(cmd)}
      difficulty={cmd.frontmatter?.difficulty}
      supportedOS={cmd.frontmatter?.supportedOS}
      category={categoryName}
      isSelected={cmd.slug === selectedSlug}
    />
  );

  return (
    <AppShell sidebarItems={sidebarItems}>
      <div className="category-page-container">
        {/* Category Filter Pills: single horizontally scrollable row below 768px, no wrapping */}
        <div className="category-pill-bar">
          <div className="category-pills">
            {(allCategories || []).map((cat) => {
              const isActive = cat.slug === slug;
              return (
                <Link
                  key={cat.slug}
                  href={`/category/${cat.slug}`}
                  className={`category-pill ${isActive ? 'active' : ''}`}
                >
                  {cat.frontmatter?.name || cat.name || cat.slug}
                </Link>
              );
            })}
          </div>
        </div>

        <div>
          <h1
            style={{
              fontSize: '28px',
              fontWeight: 500,
              color: 'var(--text-primary)',
              marginBottom: '8px',
            }}
          >
            {categoryName}
          </h1>
          <p
            style={{
              fontSize: '14px',
              color: 'var(--text-secondary, var(--text-muted))',
              lineHeight: 1.6,
            }}
          >
            {categoryDesc}
          </p>
        </div>

        <div
          style={{
            borderTop: '1px solid var(--border-subtle)',
            paddingTop: 'var(--space-section)',
          }}
        >
          <h2
            style={{
              fontSize: '18px',
              fontWeight: 500,
              color: 'var(--text-primary)',
              marginBottom: '16px',
            }}
          >
            Commands
          </h2>
          {cmdList.length === 0 ? (
            <p style={{ color: 'var(--text-muted)' }}>No commands in this category yet.</p>
          ) : slug === 'cloud-cli' ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
              {CLOUD_PROVIDERS.map((provider) => {
                const providerCmds = cmdList.filter((cmd) => {
                  const tags = (cmd.frontmatter?.tags || cmd.tags || []).map((t) =>
                    String(t).toLowerCase()
                  );
                  return tags.includes(provider.id);
                });
                return (
                  <section key={provider.id} aria-labelledby={`heading-${provider.id}`}>
                    <h3
                      id={`heading-${provider.id}`}
                      style={{
                        fontSize: '16px',
                        fontWeight: 600,
                        marginBottom: '12px',
                        color: 'var(--text-primary)',
                      }}
                    >
                      {provider.label}
                    </h3>
                    {providerCmds.length === 0 ? (
                      <p style={{ color: 'var(--text-muted)', fontSize: '14px' }}>
                        No commands in this section yet.
                      </p>
                    ) : (
                      <div className="command-cards-grid">
                        {providerCmds.map(renderCommandCard)}
                      </div>
                    )}
                  </section>
                );
              })}
              {(() => {
                const generalCmds = cmdList.filter((cmd) => {
                  const tags = (cmd.frontmatter?.tags || cmd.tags || []).map((t) =>
                    String(t).toLowerCase()
                  );
                  return !tags.includes('aws') && !tags.includes('azure') && !tags.includes('gcp');
                });
                if (generalCmds.length === 0) return null;
                return (
                  <section key="general" aria-labelledby="heading-general">
                    <h3
                      id={`heading-general`}
                      style={{
                        fontSize: '16px',
                        fontWeight: 600,
                        marginBottom: '12px',
                        color: 'var(--text-primary)',
                      }}
                    >
                      General
                    </h3>
                    <div className="command-cards-grid">{generalCmds.map(renderCommandCard)}</div>
                  </section>
                );
              })()}
            </div>
          ) : (
            <div className="command-cards-grid">{cmdList.map(renderCommandCard)}</div>
          )}
        </div>
      </div>

      <style jsx>{`
        .category-page-container {
          width: 100%;
          max-width: 1200px;
          margin: 0 auto;
          display: flex;
          flex-direction: column;
          gap: var(--space-section);
          min-width: 0;
        }

        .command-cards-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
          gap: var(--space-component, 16px);
          width: 100%;
        }
        .category-pill-bar {
          display: flex;
          align-items: center;
          background-color: var(--bg-recessed);
          border: 1px solid var(--border-subtle);
          border-radius: 6px;
          padding: 12px 16px;
          overflow-x: auto;
          -webkit-overflow-scrolling: touch;
          scrollbar-width: none;
        }

        .category-pill-bar::-webkit-scrollbar {
          display: none;
        }

        .category-pills {
          display: flex;
          gap: var(--space-tag-gap, 0.5rem);
          flex-wrap: wrap;
          overflow-x: auto;
          -webkit-overflow-scrolling: touch;
          scrollbar-width: none;
          padding-bottom: 2px;
        }

        .category-pills::-webkit-scrollbar {
          display: none;
        }

        :global(.category-pill) {
          font-size: 13px;
          font-weight: 500;
          padding: 6px 14px;
          border-radius: 4px;
          text-decoration: none !important;
          text-transform: capitalize;
          background-color: var(--bg-elevated);
          color: var(--text-secondary) !important;
          border: 1px solid var(--border-subtle);
          white-space: nowrap;
          flex-shrink: 0;
          min-height: 38px;
          display: inline-flex;
          align-items: center;
          transition: all 0.15s ease;
        }

        :global(.category-pill:hover) {
          color: var(--text-primary) !important;
          background-color: var(--bg-hover) !important;
          border-color: var(--border-section) !important;
        }

        :global(.category-pill.active) {
          background-color: var(--accent-bg) !important;
          color: var(--accent-primary) !important;
          border: 1px solid var(--accent-primary) !important;
        }

        @media (max-width: 768px) {
          .category-pills {
            flex-wrap: nowrap;
          }
        }

        @media (max-width: 640px) {
          .command-cards-grid {
            grid-template-columns: 1fr;
            gap: 12px;
          }
        }
      `}</style>
    </AppShell>
  );
}
