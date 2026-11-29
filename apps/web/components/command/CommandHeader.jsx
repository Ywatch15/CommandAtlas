import Badge from '@/components/ui/Badge.jsx';
import Chip from '@/components/ui/Chip.jsx';
import CommandIcon from '@/components/ui/CommandIcon.jsx';

const DIFF_VARIANT = {
  beginner: 'beginner',
  intermediate: 'intermediate',
  med: 'intermediate',
  advanced: 'advanced',
};

export default function CommandHeader({
  slug,
  category,
  name,
  aliases = [],
  difficulty,
  supportedOS,
  shell,
}) {
  const aliasList = Array.isArray(aliases) ? aliases : typeof aliases === 'string' ? [aliases] : [];
  const osList = Array.isArray(supportedOS)
    ? supportedOS
    : typeof supportedOS === 'string'
      ? [supportedOS]
      : [];
  const shellList = Array.isArray(shell) ? shell : typeof shell === 'string' ? [shell] : [];
  const diffKey = String(difficulty || '').toLowerCase();

  return (
    <header className="flex flex-col gap-3.5 mb-6 w-full min-w-0">
      <div className="flex items-center gap-3 flex-wrap min-w-0">
        <span className="inline-flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-lg bg-accent-bg border border-accent-primary/25 text-accent-primary shrink-0">
          <CommandIcon slug={slug || name} category={category} size={20} active />
        </span>
        <h1 className="font-mono text-[clamp(24px,5vw,36px)] font-medium text-text-primary leading-tight break-words inline-flex items-baseline gap-2.5">
          <span className="text-accent-primary select-none" aria-hidden="true">
            $
          </span>
          <span>{name}</span>
        </h1>
        {aliasList.length > 0 && (
          <div className="flex gap-2 flex-wrap">
            {aliasList.map((alias) => (
              <Chip key={alias} mono className="text-[11.5px] py-0.5 px-2 text-text-muted">
                alias: {alias}
              </Chip>
            ))}
          </div>
        )}
      </div>

      <div className="flex gap-2 flex-wrap items-center">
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
        {shellList.map((sh) => (
          <Badge key={sh} variant="shell">
            {sh}
          </Badge>
        ))}
      </div>
    </header>
  );
}
