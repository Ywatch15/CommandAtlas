# Implementation Plan: UI/UX Upgrade (shadcn/ui Primitives, Command Palette, Keybindings, Micro-Interactions)

**Date:** 2026-11-27

## Architecture

- **Headless Primitives without Tailwind:** Install `cmdk` and `@radix-ui/react-dialog` in `apps/web`, wrapped inside `apps/web/components/ui/` (`Dialog.jsx`, `Command.jsx`) and styled via existing CSS custom properties in `apps/web/app/globals.css`.
- **Dark-Only Strict Palette:** All quick actions, dialogs, and overlays adhere to `.ai/UI_DESIGN_SYSTEM.md` §11 (no light-mode toggle).

## Tasks & File Boundaries

1. **Dependencies & Primitives:**
   - Install `cmdk` and `@radix-ui/react-dialog` in `apps/web`.
   - Create `apps/web/components/ui/Dialog.jsx` (Radix Dialog wrapper with focus trap, `Esc`, `prefers-reduced-motion`).
   - Create `apps/web/components/ui/Command.jsx` (`cmdk` wrapper: `CommandDialog`, `CommandInput`, `CommandList`, `CommandEmpty`, `CommandGroup`, `CommandItem`, `CommandSeparator`).
2. **Global Keyboard Navigator & Shortcuts Dialog:**
   - TDD test `apps/web/tests/keybindings.test.js` covering `isEditableTarget`, `resolveGlobalShortcut`, and `nextWrappedIndex`.
   - `apps/web/lib/hooks/useGlobalKeybindings.js` (`⌘K` / `/` → Palette, `?` → Shortcuts Dialog, `Esc` → Close, `j` / `k` → Move selection, `c` → Copy primary syntax).
   - `apps/web/components/common/ShortcutsDialog.jsx` (built on `components/ui/Dialog.jsx`).
3. **Interactive Command Palette (`⌘K` / `/`):**
   - `apps/web/components/search/CommandPalette.jsx` searching across:
     - **Commands** (`/search-index/global.search-index.json` + Dexie `db.commands`)
     - **Categories** (`/packs/categories/category-tree.json`)
     - **Practice Scenarios** (commands containing `## Practice Problems` from Dexie / packs)
     - **Quick Actions** (`Explain "<query>"` → `/explain?q=...`, Toggle Bookmark on current `/command/[slug]`, jump to `/bookmarks`, `/practice`, `/compare`, `/explain`, open Shortcuts `?`).
   - Wire `CommandPalette` + `ShortcutsDialog` + global keybindings in `apps/web/components/layout/TopNav.jsx` (replacing `SearchModal.jsx`).
   - Support `?q=` initial input in `apps/web/app/(app)/explain/ExplainPageClient.jsx`.
   - Wire `Esc` closing mobile bottom sheet in `apps/web/components/layout/Sidebar.jsx`.
4. **Route Integrations (`j`/`k`, `c`, Cursor Spotlight, Border Glow, Reduced Motion):**
   - `apps/web/components/command/SyntaxBlock.jsx` + `apps/web/app/(app)/command/[slug]/CommandPageClient.jsx`: support `isPrimary` syntax block copy via `c` shortcut with inline/toast confirmation badge.
   - `apps/web/app/(app)/practice/[slug]/PracticeClient.jsx`: `j`/`k` problem selection navigation with scroll-into-view.
   - `apps/web/app/(app)/category/[slug]/CategoryPageClient.jsx`: `j`/`k` command card focus/selection + `Enter` to open.
   - `apps/web/components/command/CommandCard.jsx`, `apps/web/app/HomePageClient.jsx`, `apps/web/app/(app)/explain/ExplainPageClient.jsx`, `apps/web/app/globals.css`: subtle `--accent` CSS cursor-spotlight hover on cards, active focus border-glow on Explain input bar, and `@media (prefers-reduced-motion: reduce)` guards.
5. **Verification Gate:**
   - Register `apps/web/tests/keybindings.test.js` in `package.json`.
   - Run `npm run lint`, unit tests, and route verification against `localhost:4400`.
