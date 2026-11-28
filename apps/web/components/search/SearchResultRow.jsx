'use client';
import Link from 'next/link';
import Card from '@/components/ui/Card.jsx';
import Badge from '@/components/ui/Badge.jsx';
import { extractCommandSummary } from '@/lib/markdown.js';

const DIFF_VARIANT = {
  beginner: 'beginner',
  intermediate: 'intermediate',
  med: 'intermediate',
  advanced: 'advanced',
};

export default function SearchResultRow({ command, onClick }) {
  if (!command) return null;

  const { slug, name, category, difficulty, supportedOS } = command;
  const summaryText = extractCommandSummary(command);
  const osList = Array.isArray(supportedOS)
    ? supportedOS
    : typeof supportedOS === 'string'
      ? [supportedOS]
      : [];
  const diffKey = String(difficulty || '').toLowerCase();

  return (
    <Card interactive className="px-4 py-3 flex flex-col gap-1.5 min-w-0">
      <div className="flex justify-between items-baseline gap-3 min-w-0">
        <Link
          href={`/command/${slug}`}
          onClick={onClick}
          className="font-mono text-[16px] font-medium text-accent-primary hover:underline no-underline break-words focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary rounded"
        >
          {name || slug}
        </Link>
        {category && (
          <span className="text-[12px] text-text-muted capitalize shrink-0">{category}</span>
        )}
      </div>

      {summaryText && (
        <p className="text-[13px] text-text-secondary leading-snug m-0 break-words">
          {summaryText}
        </p>
      )}

      {(difficulty || osList.length > 0) && (
        <div className="flex flex-wrap items-center gap-1.5 mt-1">
          {difficulty && (
            <Badge variant={DIFF_VARIANT[diffKey] || 'default'} className="capitalize">
              {difficulty}
            </Badge>
          )}
          {osList.map((os) => (
            <Badge key={os} variant="os">
              {os}
            </Badge>
          ))}
        </div>
      )}
    </Card>
  );
}
