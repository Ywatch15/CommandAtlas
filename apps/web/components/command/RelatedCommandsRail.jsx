import Chip from '@/components/ui/Chip.jsx';

/**
 * Right-rail component showing Related Commands and Alternatives as Chips.
 */
export default function RelatedCommandsRail({ relatedCommands = [], alternatives = [] }) {
  const relList = Array.isArray(relatedCommands) ? relatedCommands : [];
  const altList = Array.isArray(alternatives) ? alternatives : [];

  if (relList.length === 0 && altList.length === 0) return null;

  const renderChipList = (list) => (
    <div className="flex flex-wrap gap-1.5">
      {list.map((item) => {
        const itemSlug = typeof item === 'string' ? item : item?.slug;
        if (!itemSlug) return null;
        return (
          <Chip key={itemSlug} href={`/command/${itemSlug}`} mono>
            {itemSlug}
          </Chip>
        );
      })}
    </div>
  );

  return (
    <aside aria-label="Related commands and alternatives" className="flex flex-col gap-5">
      {relList.length > 0 && (
        <div>
          <h3 className="font-mono text-[11px] font-medium uppercase tracking-[0.09em] text-text-muted mb-2">
            Related Commands
          </h3>
          {renderChipList(relList)}
        </div>
      )}
      {altList.length > 0 && (
        <div>
          <h3 className="font-mono text-[11px] font-medium uppercase tracking-[0.09em] text-text-muted mb-2">
            Alternatives
          </h3>
          {renderChipList(altList)}
        </div>
      )}
    </aside>
  );
}
