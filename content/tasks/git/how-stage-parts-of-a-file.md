---
slug: how-stage-parts-of-a-file
question: How do I commit only some of my edits in a file and leave the rest unstaged?
alsoAsked:
  - stage specific lines of a file in git
  - git add partial file changes
  - commit half a file in git
  - split changes in one file into two commits
  - git add -p patch mode tutorial
  - selectively stage hunks in git
  - exclude debug console logs when staging a file
category: git
difficulty: intermediate
platforms: [ any ]
commands: [ git-add, git-diff, git-status, git-commit ]
relatedTasks: [ how-diff-only-staged-changes, how-unstage-file-keep-edits ]
status: draft
---

## Short answer
Run `git add -p <file>` to step through each change hunk interactively and choose which hunks to stage (`y`) or skip (`n`).

```bash
git add -p path/to/file
```

## Platforms

### Any shell

#### Steps
1. Start interactive patch staging on the modified file:
   ```bash
   git add -p src/server.js
   ```
   > Displays the first changed hunk and prompts `Stage this hunk [y,n,q,a,d,s,e,?]?`.

2. At each prompt, type `y` to stage the hunk, `n` to skip it, `s` to split a large hunk into smaller chunks, `e` to edit individual lines manually, or `q` to quit:
   ```bash
   git diff --staged -- src/server.js
   ```
   > Verifies the exact lines queued for your next commit after finishing the interactive prompts.

3. Confirm that the skipped edits remain unstaged in your working tree:
   ```bash
   git diff -- src/server.js
   ```
   > Prints only the edits you left out of the staging area.

4. Commit the staged portion:
   ```bash
   git commit -m "Fix timeout handling in request handler"
   ```
   > Records only the staged hunks while leaving the remaining edits intact on disk for a later commit or cleanup.

#### Variations
- Interactively patch-stage across every modified tracked file in the repo: `git add -p`
- Patch-stage parts of a brand-new untracked file by registering its path first: `git add -N src/new-file.js && git add -p src/new-file.js`
- Interactively unstage specific hunks you added by mistake: `git restore --staged -p src/server.js`

## How it works
`git add -p` (`--patch`) computes the diff between your working tree and the staging index, splits it into discrete hunks, and applies only the hunks you approve into the index. Your working directory file on disk is never modified during patch staging.

## Common mistakes
- Running `git add -p` on a brand-new untracked file and seeing `No changes.`; patch mode only inspects tracked files, so run `git add -N <file>` (`--intent-to-add`) first.
- Running `git commit -a` after carefully staging partial hunks; `-a` automatically stages all remaining tracked changes in the file and defeats your partial staging. Use plain `git commit -m "..."`.
- Getting stuck when a hunk contains adjacent lines where you only want half of them and `s` says the hunk cannot be split; type `e` to open the hunk in your editor and delete unwanted `+` lines (or change unwanted `-` lines to a leading space) to stage exact lines.

## See also
- [git-add](/command/git-add)
- [git-diff](/command/git-diff)
- [Why is git diff empty after I staged my files, and how do I view what is staged?](/how/how-diff-only-staged-changes)
