---
slug: how-untrack-committed-secret-file
question: I accidentally committed a .env file—how do I stop Git from tracking it without deleting it from my disk?
alsoAsked:
  - untrack .env file in git keep local file
  - remove committed file from git but not filesystem
  - gitignore not working on already committed file
  - git rm --cached .env
  - stop git tracking config file without deleting it
  - remove secrets file from github repo keep locally
  - make git forget a tracked file
category: git
difficulty: intermediate
platforms: [ any ]
commands: [ git-rm, git-commit, git-add, git-status ]
relatedTasks: [ how-unstage-file-keep-edits ]
status: draft
---

## Short answer
Run `git rm --cached .env`, add `.env` to `.gitignore`, and commit the change to stop tracking the file while keeping your local copy on disk.

```bash
git rm --cached .env
```

## Platforms

### Any shell

#### Steps
1. Preview removing `.env` from the Git index without touching your disk file:
   ```bash
   git rm --cached --dry-run .env
   ```
   > Prints `rm '.env'` to confirm which tracked path will be unstaged and untracked without making any changes yet.

2. Remove `.env` from Git's index while preserving the file on your computer:
   ```bash
   git rm --cached .env
   ```
   > Stages the removal of `.env` from the repository index and prints `rm '.env'` while leaving the local file intact on disk.

3. Ensure `.env` is listed in `.gitignore` so Git does not re-add it later (append if missing):
   ```bash
   echo ".env" >> .gitignore
   ```
   > Appends `.env` to `.gitignore`; verify there are no duplicate entries before committing.

4. Stage `.gitignore` and commit the untracking change:
   ```bash
   git add .gitignore && git commit -m "Stop tracking .env and ignore it"
   ```
   > Commits both the removal of `.env` from version control and the updated `.gitignore`.

#### Variations
- Untrack an entire accidentally committed directory (such as `dist/` or `.vscode/`) without deleting it locally: `git rm -r --cached dist/`
- Verify `.env` is ignored after untracking: `git status --ignored`
- On Windows PowerShell, append to `.gitignore` with UTF-8 encoding so no UTF-16 BOM breaks pattern matching: `Add-Content -Path .gitignore -Value ".env" -Encoding utf8`

## How it works
`.gitignore` only ignores untracked files; once a file has been committed, Git continues tracking changes to it in the index. Passing `--cached` to `git rm` removes the file strictly from the staging index (and the next commit's snapshot) while leaving the physical file untouched in your working directory.

## Common mistakes
- Omitting `--cached` and running `git rm .env`—**warning:** without `--cached`, `git rm` deletes the file from both the Git index and your local disk. Always verify with `git rm --cached --dry-run .env` first.
- Assuming `git rm --cached` erases leaked API keys or passwords from Git history; the secret remains readable in earlier commits. If the commit was ever pushed, revoke and rotate every exposed secret immediately before attempting any history rewrite.
- Forgetting that when teammates pull this commit, Git will delete their local `.env` file because the commit records `.env` as deleted; warn teammates to back up their `.env` before pulling and commit a safe `.env.example` template instead.

## See also
- [git-rm](/command/git-rm)
- [git-commit](/command/git-commit)
- [I accidentally ran git add on the wrong file—how do I unstage it without losing my changes?](/how/how-unstage-file-keep-edits)
