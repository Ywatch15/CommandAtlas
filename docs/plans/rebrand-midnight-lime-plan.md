# Implementation Plan: Midnight Black, Pure White & Lime Green Rebrand

**Date:** 2026-11-30  
**Scope:** JavaScript-only (`.js`/`.jsx`), dark-only visual system overhaul.

## Tasks & File Boundaries

1. **Design Spec Lock (`.ai/UI_DESIGN_SYSTEM.md`):**
   - Document `#0b0b0c` Midnight Black surfaces, `#ffffff` Pure White primary text, `#c6f432` Lime Green precision accent, `--accent-foreground: #0b0b0c` dark-ink-on-lime CTA rule, Emerald/Amber/Red semantic separation, and `Space Grotesk` / `DM Sans` / `JetBrains Mono` typography tokens.
2. **Font Loading & Metadata (`apps/web/app/layout.jsx`, `manifest.json`, `favicon.svg`, `icon.svg`):**
   - Load `Space_Grotesk` (500, 600, 700), `DM_Sans` (400, 500, 600), and `JetBrains_Mono` (400, 500, 600) via `next/font/google` and attach `--font-heading`, `--font-ui`, and `--font-mono` to `<html>`.
   - Update `themeColor` in `layout.jsx` and `manifest.json` + SVG icons to `#0b0b0c` / `#121214` / `#c6f432` / `#ffffff`.
3. **Color & Typography Tokens (`apps/web/app/globals.css`, `apps/web/tailwind.config.js`, `apps/web/tests/practice-and-labs.test.js`):**
   - Replace all slate/blue tokens in `globals.css` with neutral obsidian steps (`#050506`–`#222226`), `#ffffff` / `#d4d4d8` / `#8b8d94` text scale, `#c6f432` accent, `#0b0b0c` `--accent-foreground`, `rgba(198, 244, 50, 0.12)` `--accent-soft`, and `--success` `#10b981` / `--warning` `#f59e0b` / `--danger` `#ef4444`.
   - Apply `--font-heading` (`-0.03em`) to `h1, h2, h3` in `#ffffff`, `--font-ui` to body, and `--font-mono` to commands/flags/badges/uppercase `11px` eyebrows (`0.09em`).
   - Map `text-secondary`, `accent-foreground`, `accent-soft`, `font-heading`, `font-ui`, `font-mono` in `tailwind.config.js` and add token assertions in `practice-and-labs.test.js`.
4. **Surgical Component Cleanup:**
   - Replace all legacy hex/rgba values and blue/violet gradients across `HomePageClient.jsx`, `TopNav.jsx`, `Sidebar.jsx`, `CommandPalette`, `ExplainPageClient.jsx`, `CommandBreakdownCard.jsx`, `ComparePageClient.jsx`, `LearnPathClient.jsx`, `InteractiveLabVisualizer.jsx`, `QACard.jsx`, `ProgressRing.jsx`, `Tag.jsx`, `Tabs.jsx`, `TerminalBlock.jsx`, `WorkflowStepTimeline.jsx`, `InstallAppButton.jsx`, `PracticeClient.jsx`, `Badge.jsx`, `FlagTable.jsx`, `SearchBar.jsx`, `DisplayMenu.jsx`, and `StyleguideClient.jsx`.
   - Enforce `text-accent-foreground` (`#0b0b0c`) on every solid `#c6f432` surface and verify zero white-on-lime elements exist.
5. **Verification Gate:**
   - Run `npm run verify` (`eslint`, `prettier --check`, unit tests, `test:security`), headless Playwright contrast/theme check, and isolated `next build`.
