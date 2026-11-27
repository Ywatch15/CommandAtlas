# Plan: Category Page Desktop Layout & Multi-Column Grid

**Date:** 2026-11-27
**Files:**

- `apps/web/app/(app)/category/[slug]/CategoryPageClient.jsx`
- `apps/web/components/command/CommandCard.jsx`

## Root Cause

- `CategoryPageClient.jsx` hardcodes `maxWidth: '800px'` without `width: '100%'` or `margin: '0 auto'`, pinning content to the left half of `.app-shell-main` on wide desktop screens.
- Command card lists use a single-column vertical flex stack (`flexDirection: 'column'`) instead of a responsive CSS grid.

## Changes

1. Replace the inline `maxWidth: '800px'` wrapper in `CategoryPageClient.jsx` with `.category-page-container` (`width: 100%; max-width: 1200px; margin: 0 auto;`).
2. Add `.command-cards-grid` (`display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: var(--space-component);`) with single-column fallback below `640px` (`grid-template-columns: 1fr`), used uniformly across both `cloud-cli` provider sections and standard categories.
3. Update `CommandCard.jsx` (`height: '100%'` and `marginTop: 'auto'` on the badge footer) so cards align evenly across grid rows.

## Verification

- `npm run lint` passes with 0 errors/warnings.
- Local test suite passes (`node --test ...`).
- Verify `/category/linux` and `/category/cloud-cli` HTTP 200 on running dev server (`localhost:4400`) and inspect rendered layout.
