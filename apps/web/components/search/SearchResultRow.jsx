'use client';
import Link from 'next/link';
import Card from '@/components/ui/Card.jsx';
import Badge from '@/components/ui/Badge.jsx';
import Chip from '@/components/ui/Chip.jsx';
import { extractCommandSummary } from '@/lib/markdown.js';

const DIFF_VARIANT = {
  beginner: 'beginner',
  intermediate: 'intermediate',
  med: 'intermediate',
  advanced: 'advanced',
};

export default function SearchResultRow({ command, hit = null, onClick }) {
  if (!command && !hit) return null;

  const isTask = hit?.type === 'task' || Boolean(command?.question);
  const slug = hit?.slug || command?.slug;
  const category = command?.frontmatter?.category || command?.category || hit?.category || '';
  const difficulty =
    command?.frontmatter?.difficulty || command?.difficulty || hit?.difficulty || '';
  const supportedOS = command?.frontmatter?.supportedOS || command?.supportedOS || [];
  const osList = Array.isArray(supportedOS)
    ? supportedOS
    : typeof supportedOS === 'string'
      ? [supportedOS]
      : [];
  const diffKey = String(difficulty || '').toLowerCase();
  const matchedPhrase = hit?.matchedPhrase || null;

  if (isTask) {
    const questionTitle =
      command?.frontmatter?.question || command?.question || hit?.question || slug;
    const cmds = command?.frontmatter?.commands || command?.commands || hit?.commands || [];

    return (
      <Card
        interactive
        className="px-4 py-3.5 flex flex-col gap-2 min-w-0 border-l-2 border-l-accent-primary"
      >
        <div className="flex justify-between items-start gap-3 min-w-0">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2 mb-1">
              <Badge variant="accent">Answer</Badge>
              {matchedPhrase && (
                <span className="text-[11.5px] font-mono text-text-muted truncate max-w-full">
                  Matched: &ldquo;{matchedPhrase}&rdquo;
                </span>
              )}
            </div>
            <Link
              href={`/how/${slug}`}
              onClick={onClick}
              className="text-[15.5px] font-medium text-text-primary hover:text-accent-primary no-underline hover:no-underline focus-visible:no-underline transition-colors duration-fast break-words focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary rounded"
            >
              {questionTitle}
            </Link>
          </div>
          {category && (
            <span className="text-[12px] text-text-muted capitalize shrink-0">{category}</span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
          {cmds.slice(0, 4).map((cmdSlug) => (
            <Chip key={cmdSlug} href={`/command/${cmdSlug}`} mono>
              <span className="text-accent-primary">$</span>
              <span>{cmdSlug}</span>
            </Chip>
          ))}
          {command?.hasBuilder && <Badge variant="accent">Build it</Badge>}
          {command?.hasBuilder && <Badge variant="accent">Build it</Badge>}
          {difficulty && (
            <Badge variant={DIFF_VARIANT[diffKey] || 'default'} className="capitalize">
              {difficulty}
            </Badge>
          )}
        </div>
      </Card>
    );
  }

  const name = command?.frontmatter?.name || command?.name || slug;
  const summaryText = command ? extractCommandSummary(command) : '';

  return (
    <Card interactive className="px-4 py-3 flex flex-col gap-1.5 min-w-0">
      <div className="flex justify-between items-baseline gap-3 min-w-0">
        <Link
          href={`/command/${slug}`}
          onClick={onClick}
          className="font-mono text-[16px] font-medium text-accent-primary hover:text-text-primary no-underline hover:no-underline focus-visible:no-underline transition-colors duration-fast break-words focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary rounded"
        >
          {name}
        </Link>
        {category && (
          <span className="text-[12px] text-text-muted capitalize shrink-0">{category}</span>
        )}
      </div>

      {matchedPhrase && (
        <span className="text-[11.5px] font-mono text-text-muted truncate">
          Matched: &ldquo;{matchedPhrase}&rdquo;
        </span>
      )}

      {summaryText && (
        <p className="text-[13px] text-text-secondary leading-snug m-0 break-words">
          {summaryText}
        </p>
      )}

      {(difficulty || osList.length > 0) && (
        <div className="flex flex-wrap items-center gap-1.5 mt-1">
          {command?.hasBuilder && <Badge variant="accent">Build it</Badge>}
          {command?.hasBuilder && <Badge variant="accent">Build it</Badge>}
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
