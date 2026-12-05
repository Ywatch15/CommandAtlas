---
slug: how-see-details-of-one-commit
question: How do I view the exact changes and metadata inside one specific commit?
alsoAsked:
  - inspect a single git commit diff
  - see what files changed in one commit
  - view commit author date and code changes
  - git show specific commit hash
  - check details of last commit in git
  - see exact lines changed in an older commit
  - open one git commit to read its diff
category: git
difficulty: beginner
platforms: [ any ]
commands: [ git-show, git-log ]
relatedTasks: [ how-find-who-wrote-line, how-search-history-for-deleted-code ]
status: draft
---

## Short answer
Run `git show <commit-hash>` to display a commit's metadata (author, date, full message) together with its line-by-line diff.

```bash
git show a1b2c3d
```

## Platforms

### Any shell

#### Steps
1. Find the short hash of the commit you want to inspect:
   ```bash
   git log --oneline -n 10
   ```
   > Lists the 10 most recent commits with their short hashes and subject lines.

2. Display the commit's full metadata and unified diff:
   ```bash
   git show a1b2c3d
   ```
   > Opens a pager showing the commit hash, author, timestamp, message, and line-by-line changes (press `q` to quit).

3. View only the list of changed files and line counts if the diff is large:
   ```bash
   git show --stat a1b2c3d
   ```
   > Prints the commit metadata followed by each modified file path and insertion/deletion summary without printing full code hunks.

#### Variations
- Inspect the most recent commit without typing its hash: `git show`
- Show changes to only one specific file inside that commit: `git show a1b2c3d -- src/auth.js`
- Print the complete contents of a file as it existed at that commit: `git show a1b2c3d:src/auth.js`
- Print only filenames changed in the commit with no metadata header: `git show --pretty="" --name-only a1b2c3d`

## How it works
`git show` looks up the specified Git object (commit, tag, tree, or blob) in `.git/objects`, prints its header metadata, and computes the diff between that commit and its parent commit. When you omit the commit argument, it defaults to `HEAD`.

## Common mistakes
- Running `git show` on a merge commit and seeing an empty or abbreviated diff; by default Git shows a combined diff only for files that had conflict edits, so pass `-m` (`git show -m <merge-hash>`) or `--first-parent` to view the full changes brought in by the merge.
- Getting stuck inside the pager (`less`) on a large commit; press `q` to exit, or pass `--no-pager` (`git --no-pager show --stat a1b2c3d`).
- Forgetting `--` before a file path when a filename matches a branch or tag name; separate the commit ref and path with `--` (`git show a1b2c3d -- path/to/file`).

## See also
- [git-show](/command/git-show)
- [git-log](/command/git-log)
- [Who wrote this confusing line of code and what commit introduced it?](/how/how-find-who-wrote-line)
