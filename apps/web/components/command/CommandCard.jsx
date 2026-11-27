'use client';
import Link from 'next/link';
import BadgeGroup from './BadgeGroup.jsx';

export default function CommandCard({
  slug,
  name,
  summary,
  difficulty,
  supportedOS,
  category,
  isSelected = false,
}) {
  const handleMouseMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty('--spotlight-x', `${e.clientX - rect.left}px`);
    e.currentTarget.style.setProperty('--spotlight-y', `${e.clientY - rect.top}px`);
  };

  return (
    <div
      data-command-slug={slug}
      onMouseMove={handleMouseMove}
      style={{
        backgroundColor: isSelected ? 'var(--bg-hover)' : 'var(--bg-elevated)',
        border: `1px solid ${isSelected ? 'var(--accent-primary)' : 'var(--border-subtle)'}`,
        borderRadius: '6px',
        padding: 'var(--space-component)',
        display: 'flex',
        flexDirection: 'column',
        gap: '12px',
        height: '100%',
        transition: 'border-color 0.15s ease, background-color 0.15s ease',
      }}
      className="command-card-hover ca-spotlight-card"
    >
      <Link href={`/command/${slug}`} style={{ textDecoration: 'none' }}>
        <h3
          style={{
            fontFamily: 'var(--font-mono)',
            fontSize: '16px',
            fontWeight: 500,
            color: 'var(--accent-primary)',
            cursor: 'pointer',
          }}
        >
          {name}
        </h3>
      </Link>
      {summary && (
        <p style={{ color: 'var(--text-secondary)', fontSize: '14px', lineHeight: 1.45, flex: 1 }}>
          {summary}
        </p>
      )}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '8px',
          marginTop: 'auto',
        }}
      >
        <BadgeGroup difficulty={difficulty} supportedOS={supportedOS} />
        {category && (
          <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{category}</span>
        )}
      </div>
      <style jsx>{`
        .command-card-hover:hover {
          background-color: var(--bg-hover) !important;
          border-color: var(--border-section) !important;
        }
      `}</style>
    </div>
  );
}
