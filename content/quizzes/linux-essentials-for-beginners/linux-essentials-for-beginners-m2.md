---
title: Module 2 quiz — Reading, searching, and connecting text
passMark: 70
questions:
  - id: q1
    type: mcq
    prompt: Which viewer lets you scroll forward, scroll backward, and search inside a 500 MB log file without dumping it to terminal scrollback?
    options: ["cat", "less", "head", "wc"]
    answer: 1
    explain: "`less` loads only the visible screen at a time and supports search and navigation. `cat` prints the entire file at once and floods your terminal."
    commandRef: less
  - id: q2
    type: predict
    prompt: What does this print?
    code: "echo hello | tr a-z A-Z"
    options: ["hello", "HELLO", "Hello", "nothing"]
    answer: 1
    explain: "`tr a-z A-Z` replaces every lowercase ASCII letter with its uppercase equivalent, printing `HELLO`. It does not capitalize only the first character."
    commandRef: tr
  - id: q3
    type: predict
    prompt: What does this print?
    code: "printf 'a\\nb\\na\\n' | uniq"
    options: ["a then b", "a then b then a", "a then a then b", "nothing"]
    answer: 1
    explain: "`uniq` collapses only adjacent duplicate lines, so the two `a` lines separated by `b` both remain. Sort first with `sort | uniq` to deduplicate the entire stream."
    commandRef: uniq
  - id: q4
    type: predict
    prompt: What does this print?
    code: "printf 'red,green,blue\\n' | cut -d',' -f2"
    options: ["red", "green", "blue", "red,green"]
    answer: 1
    explain: "`-d','` sets comma as the delimiter and `-f2` selects the second field, outputting `green`. Field numbering in `cut` starts at `1`, not `0`."
    commandRef: cut
  - id: q5
    type: predict
    prompt: What does this print?
    code: "printf 'one\\ntwo\\nthree\\n' | wc -l"
    options: ["2", "3", "11", "14"]
    answer: 1
    explain: "`wc -l` counts newline characters, so three newline-terminated lines print `3`. `14` would be closer to the byte count (`wc -c`), not line count."
    commandRef: wc
  - id: q6
    type: mcq
    prompt: Which command prints the last 20 lines of `/var/log/app.log`?
    options: ["head -n 20 /var/log/app.log", "tail -n 20 /var/log/app.log", "cat -n 20 /var/log/app.log", "wc -l 20 /var/log/app.log"]
    answer: 1
    explain: "`tail -n 20` reads from the end of the file. `head -n 20` reads from the beginning instead."
    commandRef: tail
  - id: q7
    type: fix
    prompt: Which command is broken when you want to search for the word `error` ignoring letter case in `app.log`?
    options: ["grep -i error app.log", "grep --ignore-case error app.log", "grep -c error app.log", "grep -in error app.log"]
    answer: 2
    explain: "`grep -c` counts matching lines case-sensitively instead of ignoring case. Use `-i` (or `--ignore-case`) for case-insensitive matching."
    commandRef: grep
  - id: q8
    type: multi
    prompt: Which two commands tell you what a short name like `ll` or `cd` actually resolves to in your shell?
    options:
      - "`type ll`"
      - "`alias`"
      - "`echo ll`"
      - "`sort ll`"
    answer: [0, 1]
    explain: "`type` reports whether a name is an alias, builtin, function, or file, and `alias` lists defined shell aliases. `echo ll` only prints the literal text `ll`."
    commandRef: type
  - id: q9
    type: mcq
    prompt: Which redirection operator appends standard output to an existing file without erasing its current contents?
    options: [">", ">>", "<", "|"]
    answer: 1
    explain: "`>>` appends output to the end of the file. A single `>` truncates and overwrites existing contents before writing."
    commandRef: echo
  - id: q10
    type: mcq
    prompt: Which command displays the numbered list of commands you previously ran in your shell?
    options: ["history", "alias", "type", "cat"]
    answer: 0
    explain: "`history` outputs previously executed shell commands so you can inspect and reuse them. `alias` shows only custom command shortcuts."
    commandRef: history
status: draft
---
