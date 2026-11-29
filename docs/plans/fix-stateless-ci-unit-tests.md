# Fix Stateless CI Unit Tests Plan

## Root Cause

In `.github/workflows/ci.yml`, the `Lint, Format & Unit Tests` job runs `npm test` on a clean checkout (`actions/checkout@v4`) where build artifacts under `generated/` and `apps/web/public/packs/` are gitignored and intentionally absent until `Content Pipeline — Full Build`.

`apps/web/tests/icon-resolver.test.js` (`maps every root category slug in category-tree.json to an explicit icon key`) called `fs.readFileSync('../public/packs/categories/category-tree.json')` unconditionally, throwing `ENOENT` on CI while passing locally when generated packs existed.

## Fix

1. Update `apps/web/tests/icon-resolver.test.js` to load canonical category slugs deterministically from committed `content/categories/*.md` files (excluding `.gitkeep`) on every run, and additionally validate `apps/web/public/packs/categories/category-tree.json` roots whenever generated packs exist locally.
2. Verify case-sensitive import paths across the repo (`DONE bad=0`) and confirm clean-checkout `npm test` in an isolated detached git worktree without generated packs.
3. Run all 5 Phase 5 verification checks (`npm run lint`, `npm run format:check`, `npm test`, `npm run test:security`, and `next build`).
