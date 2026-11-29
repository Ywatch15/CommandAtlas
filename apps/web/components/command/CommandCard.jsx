'use client';
import Link from 'next/link';
import Card from '@/components/ui/Card.jsx';
import Badge from '@/components/ui/Badge.jsx';
import CommandIcon from '@/components/ui/CommandIcon.jsx';

const DIFF_VARIANT = {
  beginner: 'beginner',
  intermediate: 'intermediate',
  med: 'intermediate',
  advanced: 'advanced',
};

export default function CommandCard({
  slug,
  name,
  summary,
  difficulty,
  supportedOS,
  category,
  categorySlug,
  variant = 'grid',
  isSelected = false,
}) {
  const osList = Array.isArray(supportedOS)
    ? supportedOS
    : typeof supportedOS === 'string'
      ? [supportedOS]
      : [];
  const diffKey = String(difficulty || '').toLowerCase();
  const resolvedCategory = categorySlug || category;

  if (variant === 'list') {
    return (
      <Card
        as="article"
        interactive
        data-command-slug={slug}
        className={`group ca-press px-4 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 min-w-0 ${
          isSelected ? 'border-accent-primary bg-hover' : ''
        }`}
      >
        <div className="flex flex-col sm:flex-row sm:items-baseline gap-1 sm:gap-3 min-w-0 flex-1">
          <Link
            href={`/command/${slug}`}
            className="inline-flex items-center gap-2 font-mono text-[15px] font-medium text-accent-primary no-underline hover:no-underline focus-visible:no-underline break-words shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary rounded"
          >
            <CommandIcon slug={slug} category={resolvedCategory} size={15} active={isSelected} />
            <span>{name}</span>
          </Link>
          {summary && (
            <p className="text-[13px] text-text-secondary leading-snug break-words line-clamp-2 sm:line-clamp-1">
              {summary}
            </p>
          )}
        </div>

        <div className="flex items-center gap-1.5 flex-wrap shrink-0">
          {difficulty && (
            <Badge variant={DIFF_VARIANT[diffKey] || 'default'} className="capitalize">
              {difficulty}
            </Badge>
          )}
          {osList.slice(0, 2).map((os) => (
            <Badge key={os} variant="os">
              {os}
            </Badge>
          ))}
        </div>
      </Card>
    );
  }

  return (
    <Card
      as="article"
      interactive
      data-command-slug={slug}
      className={`group ca-press p-4 flex flex-col justify-between gap-3 h-full min-w-0 ${
        isSelected ? 'border-accent-primary bg-hover' : ''
      }`}
    >
      <div className="flex flex-col gap-2 min-w-0">
        <Link
          href={`/command/${slug}`}
          className="inline-flex items-center gap-2 font-mono text-[16px] font-medium text-accent-primary no-underline hover:no-underline focus-visible:no-underline break-words focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary rounded self-start"
        >
          <CommandIcon slug={slug} category={resolvedCategory} size={16} active={isSelected} />
          <span>{name}</span>
        </Link>
        {summary && (
          <p className="text-[13.5px] text-text-secondary leading-relaxed break-words">{summary}</p>
        )}
      </div>

      <div className="flex items-center justify-between flex-wrap gap-2 pt-2 border-t border-border-subtle/70 mt-auto">
        <div className="flex flex-wrap items-center gap-1.5">
          {difficulty && (
            <Badge variant={DIFF_VARIANT[diffKey] || 'default'} className="capitalize">
              {difficulty}
            </Badge>
          )}
          {osList.slice(0, 3).map((os) => (
            <Badge key={os} variant="os">
              {os}
            </Badge>
          ))}
        </div>
        {category && <span className="text-[11.5px] text-text-muted break-words">{category}</span>}
      </div>
    </Card>
  );
}
