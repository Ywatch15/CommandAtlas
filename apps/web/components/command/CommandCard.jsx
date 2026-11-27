'use client';
import Link from 'next/link';
import Card from '@/components/ui/Card.jsx';
import Badge from '@/components/ui/Badge.jsx';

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
  isSelected = false,
}) {
  const osList = Array.isArray(supportedOS)
    ? supportedOS
    : typeof supportedOS === 'string'
      ? [supportedOS]
      : [];
  const diffKey = String(difficulty || '').toLowerCase();

  return (
    <Card
      as="article"
      interactive
      data-command-slug={slug}
      className={`p-4 flex flex-col justify-between gap-3 h-full min-w-0 ${
        isSelected ? 'border-accent-primary bg-hover' : ''
      }`}
    >
      <div className="flex flex-col gap-2 min-w-0">
        <Link
          href={`/command/${slug}`}
          className="font-mono text-[16px] font-medium text-accent-primary hover:underline break-words focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary rounded self-start"
        >
          {name}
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
