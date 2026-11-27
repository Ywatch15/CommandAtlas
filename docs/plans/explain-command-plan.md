# Implementation Plan: One-Liner Pipe & Flag Deconstructor ("Explain Command")

**Date:** 2026-11-27
**Route:** `/explain` (`apps/web/app/(app)/explain/page.jsx`)

## Goal

Provide a zero-dependency, offline-ready client-side shell one-liner analyzer that tokenizes pipelines and chained commands, resolves commands and flags against CommandAtlas's existing local dataset, flags destructive or risky options (`--danger` / `--warning`), and renders clean vertical breakdown cards matching `.ai/UI_DESIGN_SYSTEM.md` and `apps/web/app/globals.css`.

## Architecture (Simplicity First)

- **Zero external parser libraries:** Pure JS quote-aware lexer & pipeline splitter (`apps/web/lib/explain/deconstructor.js`).
- **Lean SSG + Offline IndexedDB Support:**
  - Server component `apps/web/app/(app)/explain/page.jsx` extracts a lean command + flag index (`slug`, `name`, `aliases`, `category`, `difficulty`, `summary`, `flags`) from `getAllCommands()` so we do not serialize 366 full markdown bodies into the initial HTML payload.
  - Client component `ExplainPageClient.jsx` hydrates with the static index and merges/updates from `db.commands` in IndexedDB if installed offline.
- **No database/schema/API changes:** Pure client-side analysis.

## Tasks & File Boundaries

1. **Plan & TDD Test Suite:**
   - `docs/plans/explain-command-plan.md`
   - `apps/web/tests/explain-deconstructor.test.js` (failing tests first for lexer, pipeline splitting, flag parsing, combined short flags, multi-word commands, `xargs`/`sudo` handling, danger/warning detection, and fallbacks).
2. **Core Deconstructor Engine:**
   - `apps/web/lib/explain/deconstructor.js`
   - Exports: `parseFlagsFromBody`, `buildCommandLookup`, `tokenizeShellCommand`, `splitPipeline`, `deconstructOneLiner`, `EXAMPLE_ONELINERS`.
3. **Presentational Card Component:**
   - `apps/web/components/explain/CommandBreakdownCard.jsx`
   - Pure prop-driven component rendering stage header, command link (`/command/[slug]`) or fallback label, severity badge (`DANGER` / `CAUTION`), token-by-token flag/argument explanations, and pipeline connector badge (`|`, `&&`, `||`, `;`).
4. **Route & Navigation Integration:**
   - `apps/web/app/(app)/explain/ExplainPageClient.jsx` (input bar, quick preset examples, syntax-highlighted token preview strip, overall safety summary, vertical stack of `CommandBreakdownCard`s).
   - `apps/web/app/(app)/explain/page.jsx` (SSG wrapper).
   - `apps/web/components/layout/TopNav.jsx` (add `Explain` link).
   - `package.json` (include `apps/web/tests/explain-deconstructor.test.js` in `npm test`).
5. **Verification Gate:**
   - `npm test`, `npm run lint`, and `npm run build:web` pass with 0 errors/warnings.
