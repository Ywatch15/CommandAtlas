---
slug: how-search-text-inside-files
question: How do I search for a word or error message inside every file in a project folder?
alsoAsked:
  - search string recursively in all files linux
  - grep find text inside directory
  - find which file contains a word linux
  - grep ignore node_modules and .git folders
  - case insensitive search inside files terminal
  - grep show line numbers and surrounding context
  - search error message across codebase linux
category: linux
difficulty: beginner
platforms: [ unix ]
commands: [ grep ]
relatedTasks: [ how-find-files-by-name, how-find-and-replace-text-in-files, how-filter-out-comments-and-blank-lines, how-run-command-on-many-found-files ]
status: draft
---

## Short answer
Run `grep -rnI "<text>" <directory>` to recursively search text files for a string while printing filenames and line numbers and skipping binary files.

```bash
grep -rnI --exclude-dir={.git,node_modules} "Connection refused" .
```

## Platforms

### Linux and macOS (bash, zsh)

#### Steps
1. Search recursively through the current directory, showing filenames and line numbers while skipping binaries and dependency folders:
   ```bash
   grep -rnI --exclude-dir=.git --exclude-dir=node_modules "Connection refused" .
   ```
   > Prints each match in the format `./path/to/file:42:Error: Connection refused`.

2. Repeat with case-insensitive matching if capitalization might vary:
   ```bash
   grep -rniI --exclude-dir=.git --exclude-dir=node_modules "timeout" .
   ```
   > Matches `timeout`, `Timeout`, and `TIMEOUT` across all text files.

3. Print only the matching file paths when you have hundreds of hits:
   ```bash
   grep -rlI --exclude-dir=.git --exclude-dir=node_modules "API_BASE_URL" .
   ```
   > Lists each matching filename once without printing individual matching lines.

#### Variations
- Show 3 lines of context before and after every match: `grep -rnI -C 3 "panic:" ./logs`
- Search for a literal string containing regex punctuation like dots, brackets, or dollar signs (no escaping needed): `grep -rnFI "price[0].$usd" ./src`
- Match multiple terms at once with extended regular expressions: `grep -rnEI "ERROR|FATAL|CRITICAL" /var/log/myapp`
- Restrict the search to specific file extensions: `grep -rn --include="*.js" --include="*.jsx" "useEffect" ./src`

## How it works
`grep` scans input files line by line against a regular expression (or literal string with `-F`) and prints matching lines. `-r` walks subdirectories recursively, `-n` prefixes matching line numbers, `-I` skips binary files automatically, and `--exclude-dir` prevents wasting time inside huge folders like `.git` or `node_modules`.

## Common mistakes
- **Linux and macOS:** Searching for a pattern that starts with a hyphen (such as `-rf` or `--port`), which `grep` interprets as a flag; pass `-e` or `--` before the pattern (`grep -rn -- "--port" .`).
- **Linux and macOS:** Forgetting to exclude `.git` and `node_modules` in a project directory, which floods output with thousands of vendor matches; always pass `--exclude-dir=.git --exclude-dir=node_modules`.
- **Linux and macOS:** Using `-P` (Perl-compatible regex) on macOS; macOS ships with BSD `grep`, which does not support `-P`—use `-E` (extended regex) for portability across Linux and macOS.

## See also
- [grep](/command/grep)
- [I forgot where I saved a file—how do I search for it by name or file extension?](/how/how-find-files-by-name)
- [How do I search and replace a string across one or many files safely after previewing the changes?](/how/how-find-and-replace-text-in-files)
- [How do I view a huge config file without all the # comments and empty lines cluttering the screen?](/how/how-filter-out-comments-and-blank-lines)
