---
slug: how-find-who-wrote-line
question: Who wrote this confusing line of code and what commit introduced it?
alsoAsked:
  - find author of a specific line in git
  - git blame line range
  - check which commit changed this line of code
  - see who last modified a function in git
  - git blame ignore formatting whitespace changes
  - trace history of one line in a file
  - find commit message behind a line of code
category: git
difficulty: intermediate
platforms: [ any ]
commands: [ git-blame, git-show, git-log ]
relatedTasks: [ how-see-details-of-one-commit, how-search-history-for-deleted-code ]
status: draft
---

## Short answer
Run `git blame -L <start>,<end> <file>` to find the commit hash and author that last touched those lines, then inspect that commit with `git show`.

```bash
git blame -L 40,55 src/auth.js
```

## Platforms

### Any shell

#### Steps
1. Annotate the target line range with commit hashes, authors, and timestamps:
   ```bash
   git blame -L 40,55 src/auth.js
   ```
   > Prints lines 40 through 55 prefixed with the short commit hash, author name, timestamp, and line number for each line.

2. Inspect the full commit message and surrounding diff for the hash you found:
   ```bash
   git show a1b2c3d
   ```
   > Displays the commit's full explanation and every file changed in that commit so you see why the line was written.

3. If the line was only touched by a recent reformat or indentation change, re-run blame ignoring whitespace:
   ```bash
   git blame -w -L 40,55 src/auth.js
   ```
   > Skips whitespace-only edits and points directly to the commit that wrote the underlying code.

#### Variations
- Trace lines even if they were moved or copied from another part of the file or another file: `git blame -M -C -L 40,55 src/auth.js`
- View the complete evolution of a line range across multiple past commits (not just the latest one): `git log -L 40,55:src/auth.js`
- Skip a known bulk-formatting commit by hash (Git 2.23+): `git blame --ignore-rev 9f8e7d6 -L 40,55 src/auth.js`
- Blame a specific function by name instead of line numbers: `git blame -L :verifyToken src/auth.js`

## How it works
`git blame` walks backward through commit history for a file and records the most recent commit that modified each line's content. Pairing the resulting commit hash with `git show` reveals the original author's rationale and full change context.

## Common mistakes
- Stopping at the first commit `git blame` prints when a linter or Prettier commit touched every line; use `git blame -w`, `--ignore-rev <hash>`, or `git blame <hash>^ -- <file>` (quote `"<hash>^"` or use `<hash>~1` in Windows `cmd.exe`) to look one commit further back.
- Running `git blame` on a huge file without `-L`, flooding your terminal; pass `-L <start>,<end>` or `-L <start>,+10` to limit output to the relevant block.
- Using `git blame` to find code that was already deleted from the file; deleted lines no longer appear in the current file, so search history with `git log -S` instead.

## See also
- [git-blame](/command/git-blame)
- [git-show](/command/git-show)
- [How do I view the exact changes and metadata inside one specific commit?](/how/how-see-details-of-one-commit)
- [A function disappeared months ago—how do I search commit history to find when it was removed?](/how/how-search-history-for-deleted-code)
