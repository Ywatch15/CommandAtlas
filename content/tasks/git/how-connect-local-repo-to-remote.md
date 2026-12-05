---
slug: how-connect-local-repo-to-remote
question: "How do I link a local Git folder to an empty remote repository URL and push it?"
alsoAsked:
  - "add github remote to existing local git repo"
  - "connect local project to new github repository"
  - "git remote add origin and push"
  - "upload existing local repo to empty github repo"
  - "bind local folder to remote git url"
  - "push my first local git repository to github"
  - "link git init folder to github"
category: git
difficulty: beginner
platforms: [ any ]
commands: [ git-remote, git-push, git-branch ]
relatedTasks: [ how-create-and-switch-branch, how-merge-feature-into-main ]
status: draft
---

## Short answer
Register the remote URL as `origin` with `git remote add`, then push your branch with `-u` to set upstream tracking.

```bash
git remote add origin https://github.com/owner/repo.git && git push -u origin main
```

## Platforms

### Any shell

#### Steps
1. Ensure your local branch is named `main` (and that you have at least one commit):
   ```bash
   git branch -M main
   ```
   > Renames the current local branch to `main` and prints no output on success.

2. Link your local repository to the remote URL:
   ```bash
   git remote add origin https://github.com/owner/repo.git
   ```
   > Saves `origin` as the remote name pointing to the URL and prints no output on success.

3. Verify the remote URL was recorded accurately:
   ```bash
   git remote -v
   ```
   > Prints the `origin` fetch and push URLs side by side.

4. Preview and then push your initial branch to the remote:
   ```bash
   git push --dry-run origin main && git push -u origin main
   ```
   > First simulates the push without modifying the remote, then uploads your commits to `origin/main` and sets upstream tracking.

#### Variations
- Link over SSH instead of HTTPS (requires an SSH key registered on the Git host): `git remote add origin git@github.com:owner/repo.git`
- Fix a typo if `origin` already exists (`error: remote origin already exists`): `git remote set-url origin https://github.com/owner/repo.git`
- Add a second remote (for example, `upstream` when working on a fork): `git remote add upstream https://github.com/original/repo.git`

## How it works
`git remote add origin <url>` writes the remote name and URL into `.git/config` without sending any network requests. Running `git push -u origin main` transfers your local commit history to the remote server and saves `origin/main` as the default upstream branch for future `git push` and `git pull` calls.

## Common mistakes
- Pushing before creating an initial commit, which fails with `error: src refspec main does not match any`; run `git add` and `git commit` first.
- Creating the remote repository on GitHub with a pre-generated `README.md` or `.gitignore`, which causes `git push` to fail as non-fast-forward. **Warning:** avoid running `git push --force`, which overwrites the remote's initial files; instead run `git pull origin main --allow-unrelated-histories` to integrate them before pushing.
- Running `git remote add origin` a second time to change the URL; use `git remote set-url origin <new-url>` instead.

## See also
- [git-remote](/command/git-remote)
- [git-push](/command/git-push)
- [How do I create a new branch for my feature and switch to it right away?](/how/how-create-and-switch-branch)
- [How do I combine the finished work from my feature branch into main?](/how/how-merge-feature-into-main)
