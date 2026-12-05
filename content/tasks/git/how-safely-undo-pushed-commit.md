---
slug: how-safely-undo-pushed-commit
question: I already pushed a bad commit to a shared branch—how do I undo it safely without rewriting history?
alsoAsked:
  - undo commit already pushed to github
  - reverse a bad commit on main safely
  - git revert pushed commit
  - roll back commit on shared team branch
  - undo remote commit without force push
  - revert last commit and push
  - how to cancel a commit everyone already pulled
category: git
difficulty: intermediate
platforms: [ any ]
commands: [ git-revert, git-push, git-log, git-status ]
relatedTasks: [ how-revert-merged-pull-request, how-undo-last-commit-keep-code, how-erase-last-commit-and-changes ]
status: draft
---

## Short answer
Run `git revert <commit-hash>` to create a new commit that applies the exact inverse changes, then push it normally with `git push`.

```bash
git revert a1b2c3d && git push
```

## Platforms

### Any shell

#### Steps
1. Locate the hash of the pushed commit you want to undo:
   ```bash
   git log --oneline -n 10
   ```
   > Lists recent commits with their short hashes and messages so you can copy the exact commit hash.

2. Confirm your working tree is clean before reverting:
   ```bash
   git status
   ```
   > Verifies you have no uncommitted edits that could interfere with the revert patch.

3. Create an inverse commit that undoes the bad commit:
   ```bash
   git revert a1b2c3d
   ```
   > Applies the reverse diff, opens your editor with a prefilled `Revert "..."` message (save and close to finish), and records a new commit on your branch.

4. Push the revert commit to the remote branch:
   ```bash
   git push
   ```
   > Uploads the new revert commit cleanly without rewriting history or requiring a force push.

#### Variations
- Accept the default revert commit message without opening an editor: `git revert --no-edit a1b2c3d`
- Stage the inverse changes without creating a commit yet (useful when reverting several commits into one combined commit): `git revert --no-commit a1b2c3d`
- Revert a contiguous range of non-merge commits (inclusive of `<oldest>`): `git revert --no-commit a1b2c3d^..e4f5g6h && git commit -m "Revert broken release batch"`
- On Windows Command Prompt (`cmd.exe`), quote `^` (`"a1b2c3d^..e4f5g6h"`) or use `~1` (`a1b2c3d~1..e4f5g6h`), because `cmd.exe` treats unquoted `^` as an escape character.

## How it works
Instead of deleting an existing commit from history, `git revert` computes the exact inverse diff of the target commit and applies it as a brand-new commit on top of `HEAD`. Because all earlier commit hashes remain untouched, teammates can run `git pull` cleanly with no history divergence.

## Common mistakes
- Using `git reset --hard` followed by `git push --force` on `main` or another shared branch—**warning:** force-pushing rewrites shared commit history and breaks every teammate's local clone. Always use `git revert` on shared branches.
- Running plain `git revert <hash>` on a merge commit, which fails with `error: commit ... is a merge but no -m option was given`; pass `-m 1` (`git revert -m 1 <merge-hash>`) to revert relative to the mainline parent.
- Reverting a commit that leaked passwords or API keys and assuming the secret is gone; `git revert` leaves the original commit in history, so rotate any exposed credentials immediately.

## See also
- [git-revert](/command/git-revert)
- [git-push](/command/git-push)
- [How do I safely undo an entire merge commit on main without breaking history for everyone else?](/how/how-revert-merged-pull-request)
- [How do I undo my last local commit while keeping all my code changes so I can edit them?](/how/how-undo-last-commit-keep-code)
