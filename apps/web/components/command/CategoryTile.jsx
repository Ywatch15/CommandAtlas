'use client';
import Card from '@/components/ui/Card.jsx';
import Badge from '@/components/ui/Badge.jsx';

export function CategoryIcon({ slug }) {
  const common = {
    width: 18,
    height: 18,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.75,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    'aria-hidden': 'true',
  };

  if (slug === 'git') {
    return (
      <svg {...common}>
        <line x1="6" y1="3" x2="6" y2="15" />
        <circle cx="18" cy="6" r="3" />
        <circle cx="6" cy="18" r="3" />
        <path d="M18 9a9 9 0 0 1-9 9" />
      </svg>
    );
  }
  if (slug === 'docker' || slug === 'kubernetes' || slug === 'package-managers') {
    return (
      <svg {...common}>
        <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
        <polyline points="3.27 6.96 12 12.01 20.73 6.96" />
        <line x1="12" y1="22.08" x2="12" y2="12" />
      </svg>
    );
  }
  if (slug === 'networking' || slug === 'cloud-cli') {
    return (
      <svg {...common}>
        <circle cx="12" cy="12" r="10" />
        <line x1="2" y1="12" x2="22" y2="12" />
        <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
      </svg>
    );
  }
  if (slug === 'permissions' || slug === 'ssh') {
    return (
      <svg {...common}>
        <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
        <path d="M7 11V7a5 5 0 0 1 10 0v4" />
      </svg>
    );
  }
  if (slug === 'file-systems') {
    return (
      <svg {...common}>
        <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
      </svg>
    );
  }
  if (slug === 'processes' || slug === 'kernel' || slug === 'system-calls') {
    return (
      <svg {...common}>
        <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
      </svg>
    );
  }
  if (slug === 'cron') {
    return (
      <svg {...common}>
        <circle cx="12" cy="12" r="10" />
        <polyline points="12 6 12 12 16 14" />
      </svg>
    );
  }
  if (slug === 'text-processing' || slug === 'regex') {
    return (
      <svg {...common}>
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
        <polyline points="14 2 14 8 20 8" />
        <line x1="8" y1="13" x2="16" y2="13" />
        <line x1="8" y1="17" x2="13" y2="17" />
      </svg>
    );
  }
  if (slug === 'devops-utilities') {
    return (
      <svg {...common}>
        <circle cx="12" cy="12" r="3" />
        <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" />
      </svg>
    );
  }
  return (
    <svg {...common}>
      <polyline points="4 17 10 11 4 5" />
      <line x1="12" y1="19" x2="20" y2="19" />
    </svg>
  );
}

/**
 * Shared CategoryTile used on both Home bento grid and /categories discovery page.
 */
export default function CategoryTile({ category, count = 0, className = '' }) {
  const slug = category.slug;
  const name = category.frontmatter?.name || category.name || slug;
  const description = category.frontmatter?.description || category.description || '';

  return (
    <Card
      href={`/category/${slug}`}
      interactive
      className={`p-4 sm:p-5 flex flex-col justify-between gap-4 min-h-[136px] min-w-0 h-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary ${className}`}
    >
      <div className="min-w-0">
        <div className="flex items-start justify-between gap-2 mb-2.5 min-w-0">
          <span className="inline-flex items-center gap-2 text-accent-primary min-w-0">
            <span className="inline-flex items-center justify-center w-7 h-7 rounded-md bg-accent-bg border border-accent-primary/20 shrink-0">
              <CategoryIcon slug={slug} />
            </span>
            <h3 className="text-[15px] font-medium text-text-primary break-words min-w-0">
              {name}
            </h3>
          </span>
          <Badge variant="default" className="font-mono shrink-0">
            {count} {count === 1 ? 'cmd' : 'cmds'}
          </Badge>
        </div>
        {description && (
          <p className="text-[13px] text-text-secondary leading-relaxed break-words">
            {description}
          </p>
        )}
      </div>

      <div className="flex items-center justify-between gap-2 pt-2 border-t border-border-subtle/70 text-[12px] text-text-muted min-w-0">
        <span className="font-mono truncate">/{slug}</span>
        <span className="text-accent-primary font-medium shrink-0">Open &rarr;</span>
      </div>
    </Card>
  );
}
