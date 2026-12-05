---
slug: how-search-text-in-files
question: "How do I search for text inside files across a directory?"
alsoAsked:
  - "find string in folder recursively"
  - "grep word in all files"
  - "search code for error message"
  - "find text inside source files"
  - "locate phrase across project directory"
  - "case insensitive search in files"
category: linux
difficulty: beginner
platforms: [ unix ]
commands: [ grep, find, awk ]
relatedTasks: [ how-find-large-files ]
status: draft
---

## Short answer
Run `grep -rn "pattern" .` to recursively search all files in the current directory and print matching filenames and line numbers.

```bash
grep -rn "ERROR" ./logs
```

## Platforms

### Linux and macOS (bash, zsh)

#### Steps
1. Run `grep -rn "search term" <directory>` (`-r` recursive, `-n` line numbers).
2. Add `-i` for case-insensitive matching (`grep -rni "timeout" ./src`).
3. Exclude noisy directories like `.git` or `node_modules` with `--exclude-dir`: `grep -rn --exclude-dir={.git,node_modules} "TODO" .`.

#### Variations
Search fixed literal characters cleanly without regex escaping (useful for dots, brackets, or URLs):

```bash
grep -rnF "127.0.0.1:5432" ./config
```

Print only filenames containing at least one match:

```bash
grep -rl "JWT_SECRET" ./apps
```

## How it works
`grep` reads files line by line and evaluates fixed strings (`-F`) or regular expressions against each line, printing only matching lines along with their file path and line number when scanning multiple files.

## Common mistakes
- **Linux and macOS:** Forgetting `-r` when passing a directory, causing `grep: ./src: Is a directory`.
- **Linux and macOS:** Scanning `node_modules` or `.git`, turning a 50ms search into a multi-second scan over thousands of irrelevant files.
- **Linux and macOS:** Searching dots or brackets (`"10.0.0.1"`, `"[error]"`) without `-F` or escaping, causing unintended regex matches.

## See also
- Pipe `find` or use `--include="*.js"` to limit matches to specific file extensions.
