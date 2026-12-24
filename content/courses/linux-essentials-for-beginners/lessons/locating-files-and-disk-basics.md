---
title: Locating Files and Checking Disk Usage
minutes: 18
objectives:
  - Locate files by name when you do not remember their exact directory path.
  - Visualize directory hierarchy depth without printing overwhelming file lists.
  - Distinguish total filesystem free space from the size of individual folders.
items:
  - type: command
    ref: tree
  - type: command
    ref: find
  - type: task
    ref: how-find-files-by-name
  - type: command
    ref: locate
  - type: command
    ref: df
  - type: command
    ref: du
  - type: task
    ref: how-check-disk-space-left
  - type: workflow
    ref: find-large-files
practice: [linux, file-systems]
quiz: linux-essentials-for-beginners-m1
status: draft
---

## Why it matters
When a project grows or a server runs out of space, clicking through folders manually is too slow. Pairing live search with filesystem summaries lets you pinpoint missing files and oversized directories in seconds.

## Lesson notes
Start with `tree` to build a mental picture of a small folder structure. Move to `find` and `how-find-files-by-name` to search live directories accurately, then compare that approach with `locate`, which reads a prebuilt database and returns stale results for brand-new files. Next, read `df`, `du`, and `how-check-disk-space-left` together: `df` reports mounted filesystem capacity while `du` totals space inside specific folders. Finish by stepping through the `find-large-files` workflow to see how search and disk checks combine during real cleanup. Common traps include searching from `/` without scoping permissions, expecting `locate` to show a file you just created, and confusing `du` folder totals with `df` partition free space.

## Recap
- Use `tree` to inspect small folder hierarchies at a glance.
- Choose `find` for live, accurate searches and `locate` only when indexed speed matters.
- Pair `df` for partition headroom with `du` to track down heavy subdirectories.
- Practice the `find-large-files` workflow when storage fills up unexpectedly.
