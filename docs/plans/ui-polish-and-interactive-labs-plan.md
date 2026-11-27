# Implementation Plan: UI Fixes & Interactive Visual Labs

**Date:** 2026-11-27

## Scope

1. **Toolbar Buttons (`apps/web/components/common/SortFilterBar.jsx`):**
   - Style Difficulty segmented control (`Beginner`, `Intermediate`, `Advanced`) and `Expand All` / `Collapse All` buttons with `appearance: none`, stepped-dark tokens (`--bg-recessed`, `--bg-elevated`, `--bg-hover`, `--border-subtle`, `--accent-primary`), and `:focus-visible` outlines.
2. **Practice Progressive Disclosure (`apps/web/lib/markdown.js`, `apps/web/components/common/QACard.jsx`, `apps/web/app/(app)/practice/[slug]/PracticeClient.jsx`):**
   - Parse multi-problem `## Practice Problems` sections (`**Problem:**`, `**Hint:**`, `**Solution:**`) via `parsePracticeProblems`.
   - Hide hints and solutions by default per question, provide per-question `Reveal Hint`, `Reveal Solution`, and `Try Command` quick-check controls, and reset disclosure state on problem switch.
3. **Compare Presets Empty State (`apps/web/app/(app)/compare/ComparePageClient.jsx`):**
   - Replace empty initial state with clickable "Popular Comparisons" preset cards verified against the command dataset (`chmod vs chown`, `ps vs htop`, `grep vs awk`, `curl vs wget`, `ssh vs scp`, `bind vs bg`, `docker-run vs docker-exec`, `sed vs awk`).
4. **8 Learning Paths & Interactive Visual Labs (`apps/web/lib/learningPathsData.js`, `apps/web/lib/learningSandbox.js`, `apps/web/components/learning/InteractiveLabVisualizer.jsx`, `apps/web/app/(app)/learning/LearningDiscoveryClient.jsx`, `apps/web/app/(app)/learn/[pathSlug]/LearnPathClient.jsx`):**
   - Expand curriculum from 4 to 8 paths (30 steps total) with `diagramType`, `diagramState`, `commandRef`, `sandboxCommand`, and `expectedOutput`.
   - Build pure CSS isometric (`perspective(900px) rotateX(18deg)`) + animated SVG visualizer with `idle`, `running`, and `completed` states and `prefers-reduced-motion: reduce` support.
   - Add interactive simulated terminal sandbox per step that runs commands, triggers the diagram, and unlocks `Mark Step Complete` persisted in IndexedDB.
