'use client';
import { DIFFICULTY, SUPPORTED_OS } from '@commandatlas/shared/constants.js';

export default function FacetSidebar({ facets, onFacetChange, categories = [] }) {
  const handleCategoryChange = (e) => {
    onFacetChange({ ...facets, category: e.target.value || null });
  };

  const handleDifficultyChange = (e) => {
    onFacetChange({ ...facets, difficulty: e.target.value || null });
  };

  const handleOSChange = (os) => {
    const currentOS = facets.supportedOS || [];
    const updated = currentOS.includes(os)
      ? currentOS.filter((item) => item !== os)
      : [...currentOS, os];
    onFacetChange({ ...facets, supportedOS: updated.length > 0 ? updated : null });
  };

  return (
    <aside
      aria-label="Search filters"
      className="search-facet-sidebar"
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '20px',
        padding: '16px',
        backgroundColor: 'var(--bg-surface)',
        border: '1px solid var(--border-subtle)',
        borderRadius: '4px',
        fontSize: '13px',
        boxSizing: 'border-box',
      }}
    >
      <div>
        <label
          htmlFor="facet-category-select"
          style={{
            display: 'block',
            color: 'var(--text-primary)',
            marginBottom: '8px',
            fontWeight: 500,
          }}
        >
          Category
        </label>
        <select
          id="facet-category-select"
          value={facets.category || ''}
          onChange={handleCategoryChange}
          style={{
            width: '100%',
            backgroundColor: 'var(--bg-base)',
            color: 'var(--text-primary)',
            border: '1px solid var(--border-subtle)',
            borderRadius: '4px',
            padding: '8px 12px',
            fontSize: '13px',
            minHeight: '44px',
            boxSizing: 'border-box',
          }}
        >
          <option value="">All Categories</option>
          {categories.map((cat) => (
            <option key={cat.slug} value={cat.slug}>
              {cat.frontmatter?.name || cat.name || cat.slug}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label
          htmlFor="facet-difficulty-select"
          style={{
            display: 'block',
            color: 'var(--text-primary)',
            marginBottom: '8px',
            fontWeight: 500,
          }}
        >
          Difficulty
        </label>
        <select
          id="facet-difficulty-select"
          value={facets.difficulty || ''}
          onChange={handleDifficultyChange}
          style={{
            width: '100%',
            backgroundColor: 'var(--bg-base)',
            color: 'var(--text-primary)',
            border: '1px solid var(--border-subtle)',
            borderRadius: '4px',
            padding: '8px 12px',
            fontSize: '13px',
            minHeight: '44px',
            boxSizing: 'border-box',
          }}
        >
          <option value="">All Difficulties</option>
          {Object.values(DIFFICULTY).map((diff) => (
            <option key={diff} value={diff}>
              {diff.charAt(0).toUpperCase() + diff.slice(1)}
            </option>
          ))}
        </select>
      </div>

      <div>
        <h2 style={{ color: 'var(--text-primary)', marginBottom: '8px', fontWeight: 500 }}>
          Operating System
        </h2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
          {Object.values(SUPPORTED_OS).map((os) => {
            const isChecked = (facets.supportedOS || []).includes(os);
            return (
              <label
                key={os}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  color: isChecked ? 'var(--text-primary)' : 'var(--text-muted)',
                  cursor: 'pointer',
                  fontSize: '13px',
                  minHeight: '36px',
                }}
              >
                <input
                  type="checkbox"
                  checked={isChecked}
                  onChange={() => handleOSChange(os)}
                  style={{ cursor: 'pointer', width: '18px', height: '18px' }}
                />
                <span style={{ textTransform: 'uppercase' }}>{os}</span>
              </label>
            );
          })}
        </div>
      </div>

      <style jsx>{`
        .search-facet-sidebar {
          width: 220px;
          flex-shrink: 0;
        }
        @media (max-width: 768px) {
          .search-facet-sidebar {
            width: 100%;
          }
        }
      `}</style>
    </aside>
  );
}
