---
slug: how-stash-untracked-new-files
question: Stashing ignored the brand-new files I created—how do I include untracked files in a stash?
alsoAsked:
  - git stash include untracked files
  - stash newly created files git
  - why didn't git stash save my new file
  - git stash -u command
  - save untracked files in git stash with message
  - stash modified and new files together
  - git stash all files including new ones
category: git
difficulty: intermediate
platforms: [ any ]
commands: [ git-stash, git-status ]
relatedTasks: [ how-bring-back-stashed-work, how-move-uncommitted-changes-to-new-branch ]
status: draft
---

## Short answer
Run `git stash push -u` (or `--include-untracked`) to stash both tracked modifications and newly created untracked files.

```bash
git stash push -u -m "WIP: new feature files"
```

## Platforms

### Any shell

#### Steps
1. Check which files are modified and which are untracked before stashing:
   ```bash
   git status
   ```
   > Lists both tracked changes and brand-new files under `Untracked files`.

2. Stash tracked edits and untracked files together with a descriptive label:
   ```bash
   git stash push -u -m "WIP: new feature files"
   ```
   > Saves tracked and untracked files into `stash@{0}`, cleans them from the working directory, and prints `Saved working directory and index state On <branch>: WIP: new feature files`.

3. Verify your working directory is now completely clean:
   ```bash
   git status
   ```
   > Displays `nothing to commit, working tree clean`.

4. Inspect the stash later (including the untracked files inside it):
   ```bash
   git stash show -u --stat "stash@{0}"
   ```
   > Lists both modified tracked files and the stashed untracked files stored in `stash@{0}`.

#### Variations
- Stash only one specific untracked file or directory while leaving other edits in place: `git stash push -u -m "WIP helper" -- src/new-helper.js`
- Also stash `.gitignore`d files (use carefully): `git stash push -a -m "Full workspace snapshot"`
- On Windows PowerShell, always quote stash references like `"stash@{0}"` because PowerShell treats unquoted `{}` as a script block.

## How it works
Plain `git stash` only snapshots files that Git already knows about in the index. Passing `-u` (`--include-untracked`) tells Git to pack untracked (non-ignored) files into an additional parent commit inside the stash entry and remove them from the working tree until you run `git stash pop` or `git stash apply`.

## Common mistakes
- Using `-a` (`--all`) when you only meant `-u`—**warning:** `-a` also removes and stashes ignored files like `.env`, local configs, or `node_modules/`, which can break your local environment or create a huge stash. Check `git status` and use `-u` unless you explicitly need ignored files stashed.
- Running `git stash show` without `-u` and panicking that your untracked files vanished; by default `git stash show` omits the untracked-files tree, so pass `-u` (`git stash show -u -p "stash@{0}"`) to inspect them.
- Running `git stash pop` when a new file with the exact same name already exists in the working tree; Git aborts to avoid overwriting it, so rename or move the conflicting file first.

## See also
- [git-stash](/command/git-stash)
- [git-status](/command/git-status)
- [How do I inspect my saved stashes and restore one back into my working folder?](/how/how-bring-back-stashed-work)
- [I started editing files on main by mistake—how do I move those uncommitted changes to a fresh branch?](/how/how-move-uncommitted-changes-to-new-branch)
