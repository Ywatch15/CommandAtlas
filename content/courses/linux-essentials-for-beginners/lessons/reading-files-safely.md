---
title: Reading Files and Live Logs Safely
minutes: 15
objectives:
  - Choose between dumping a short file, paging through a long file, and slicing the ends.
  - Count lines, words, or bytes in text files without opening an editor.
  - Follow appending log files in real time to observe changes as they happen.
items:
  - type: command
    ref: cat
  - type: command
    ref: less
  - type: command
    ref: head
  - type: command
    ref: tail
  - type: command
    ref: wc
  - type: task
    ref: how-view-file-contents
  - type: task
    ref: how-view-first-or-last-lines
  - type: task
    ref: how-watch-live-log-file
practice: [text-processing, linux]
quiz: linux-essentials-for-beginners-m2
status: draft
---

## Why it matters
Dumping a massive log file straight to your terminal floods scrollback and wastes time. Reading files with the right viewer keeps output readable and avoids accidentally editing files you only meant to inspect.

## Lesson notes
Start with `cat` and `how-view-file-contents` for short configuration snippets, then switch immediately to `less` so you can page, search, and quit cleanly on longer files. Move to `head`, `tail`, and `how-view-first-or-last-lines` to inspect headers or recent entries without loading the whole file into view. Read `wc` next to measure file size in lines or words before deciding how to browse it. Finish with `how-watch-live-log-file` to watch new lines appear in real time. Common traps include running `cat` on multi-megabyte logs, forgetting how to exit a pager cleanly, and leaving a live log stream running when you meant to check a snapshot.

## Recap
- Use `cat` only for short files; prefer `less` for anything longer than one screen.
- Slice the top or bottom of large files with `head` and `tail`.
- Check line counts with `wc` to gauge file size before processing.
- Follow active log files with the task pattern in `how-watch-live-log-file`.
