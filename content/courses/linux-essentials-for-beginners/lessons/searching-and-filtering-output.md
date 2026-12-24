---
title: Searching and Filtering Text Output
minutes: 18
objectives:
  - Match relevant lines across files or command output using pattern search.
  - Clean noisy config files by stripping blank lines and comment markers.
  - Extract columns, sort entries, and remove consecutive duplicate lines accurately.
items:
  - type: command
    ref: grep
  - type: task
    ref: how-search-text-inside-files
  - type: task
    ref: how-filter-out-comments-and-blank-lines
  - type: command
    ref: cut
  - type: command
    ref: sort
  - type: command
    ref: uniq
  - type: task
    ref: how-sort-and-deduplicate-lines
practice: [text-processing, linux]
quiz: linux-essentials-for-beginners-m2
status: draft
---

## Why it matters
System logs, CSV exports, and config files often contain thousands of lines when you only need five. Filtering and summarizing text straight from the shell turns raw output into direct answers without opening a spreadsheet.

## Lesson notes
Open `grep` and `how-search-text-inside-files` first so you can isolate matching lines quickly. Follow with `how-filter-out-comments-and-blank-lines` to practice stripping noise from configuration files before reading them. Next, review `cut` for pulling specific delimited fields, then read `sort`, `uniq`, and `how-sort-and-deduplicate-lines` together so you see how ordered deduplication works. The biggest trap here is running `uniq` on unsorted input: `uniq` only collapses adjacent duplicate lines, so identical lines separated by other rows remain. Another common mistake is forgetting case sensitivity when searching text or passing the wrong delimiter to `cut` on tab- versus comma-separated data.

## Recap
- Filter matching lines quickly with `grep` before reading surrounding context.
- Strip comments and blank lines when auditing long configuration files.
- Extract structured fields with `cut` using the exact delimiter in your input.
- Always run `sort` before `uniq` so every duplicate sits on adjacent lines.
