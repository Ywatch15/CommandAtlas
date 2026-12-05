---
slug: how-search-history-for-deleted-code
question: A function disappeared months ago—how do I search commit history to find when it was removed?
alsoAsked:
  - find commit that deleted a function git
  - search git history for a string in code
  - git log pickaxe search deleted code
  - find when a line of code was removed git
  - search old commits for missing variable name
  - git log -S vs -G search diffs
  - find deleted file in git commit history
category: git
difficulty: intermediate
platforms: [ any ]
commands: [ git-log, git-show ]
relatedTasks: [ how-find-who-wrote-line, how-restore-file-from-older-commit, how-see-details-of-one-commit, how-find-commit-that-introduced-bug ]
status: draft
---

## Short answer
Use Git's pickaxe search (`git log -S "<functionName>" --oneline`) to find every commit that added or removed occurrences of that string, then inspect the matching commit with `git show`.

```bash
git log -S "calculateTax" --oneline
```

## Platforms

### Any shell

#### Steps
1. Search commit diffs for every commit where the count of your target string changed (added or deleted):
   ```bash
   git log -S "calculateTax" --oneline
   ```
   > Lists matching commits from newest to oldest—the top commit is typically the one that deleted the function, and the oldest is the one that introduced it.

2. Inspect the exact patch of the commit that removed it:
   ```bash
   git show a1b2c3d
   ```
   > Displays the commit message, author, date, and the removed lines (`-`) showing why and how the function was deleted.

3. If you want to search across all branches (not only the current branch):
   ```bash
   git log --all -S "calculateTax" --oneline
   ```
   > Searches reachable commits across every local and remote-tracking branch.

#### Variations
- Search commit diffs using a regular expression instead of a literal occurrence-count change: `git log -G "function\s+calculateTax" --oneline`
- Print the matching diffs inline right away without a second `git show` step: `git log -S "calculateTax" -p`
- Find when an entire file path was deleted (including across merges): `git log --full-history --stat -- path/to/deleted-file.js`
- Narrow the search to a single directory for speed in large repositories: `git log -S "calculateTax" --oneline -- src/billing/`

## How it works
`git log -S <string>` (pickaxe search) counts how many times `<string>` appears in each file before and after every commit and prints only commits where that count changed. `git log -G <regex>` instead scans the actual diff text line-by-line against a regular expression, which also catches commits that edited a line without changing the total occurrence count.

## Common mistakes
- Confusing `-S` with `--grep`; `--grep` searches commit *messages* only, whereas `-S` and `-G` search the actual *code changes* inside diffs.
- Using `-S` when a line was moved or edited in place while keeping the same function name count (for example, changing a function's parameters); use `-G "<regex>"` when the string appeared on both a `-` line and a `+` line in the same commit.
- Using single quotes around search terms in Windows Command Prompt (`cmd.exe`); always wrap search strings in double quotes (`git log -S "calculateTax" --oneline`) so `cmd.exe` parses them cleanly.

## See also
- [git-log](/command/git-log)
- [git-show](/command/git-show)
- [Who wrote this confusing line of code and what commit introduced it?](/how/how-find-who-wrote-line)
- [How do I grab an older version of a single file from a past commit or another branch?](/how/how-restore-file-from-older-commit)
