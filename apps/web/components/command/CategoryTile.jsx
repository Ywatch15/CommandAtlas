'use client';
import Card from '@/components/ui/Card.jsx';
import Badge from '@/components/ui/Badge.jsx';
import CategoryIcon from '@/components/ui/CategoryIcon.jsx';

export { CategoryIcon };

export default function CategoryTile({ category, count, className = '' }) {
  const slug = category.slug;
  const name = category.frontmatter?.name || category.name || slug;
  const description = category.frontmatter?.description || category.description || '';

  return (
    <Card
      href={`/category/${slug}`}
      interactive
      className={`group p-4 sm:p-5 flex flex-col justify-between gap-4 min-h-[136px] min-w-0 h-full no-underline hover:no-underline focus-visible:no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary ${className}`}
    >
      <div className="min-w-0">
        <div className="flex items-start justify-between gap-2 mb-2.5 min-w-0">
          <span className="inline-flex items-center gap-2 min-w-0">
            <span className="inline-flex items-center justify-center w-7 h-7 rounded-md bg-recessed border border-border-subtle group-hover:bg-accent-bg group-hover:border-accent-primary/30 transition-colors duration-fast shrink-0">
              <CategoryIcon slug={slug} size={15} />
            </span>
            <span className="font-display text-[15.5px] font-medium text-text-primary group-hover:text-accent-primary transition-colors duration-fast tracking-tight truncate">
              {name}
            </span>
          </span>
          {typeof count === 'number' && (
            <Badge className="font-mono shrink-0">
              {count} {count === 1 ? 'cmd' : 'cmds'}
            </Badge>
          )}
        </div>
        {description && (
          <p className="text-[13px] text-text-secondary leading-relaxed line-clamp-2 m-0 break-words">
            {description}
          </p>
        )}
      </div>
      <div className="flex items-center justify-between text-[12px] font-medium text-text-muted pt-2 border-t border-border-subtle">
        <span className="font-mono text-text-muted group-hover:text-text-secondary transition-colors duration-fast">
          /{slug}
        </span>
        <span
          className="text-text-muted group-hover:text-accent-primary transition-colors duration-fast"
          aria-hidden="true"
        >
          Browse &rarr;
        </span>
      </div>
    </Card>
  );
}
