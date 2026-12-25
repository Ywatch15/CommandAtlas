---
title: Git and Open Source
audience: student
level: Beginner to intermediate
estimatedWeeks: 6
icon: branch
summary: From first commit to a merged pull request, and every Git rescue in between.
status: draft
outcomes:
  - You can configure Git, stage focused changes, and write clean commits.
  - You can branch, switch, merge, and rebase safely for pull requests.
  - You can resolve merge conflicts and undo mistakes without losing commits.
  - You can hunt regressions with git bisect and inspect history with blame and
    show.
milestones:
  - id: foundations
    title: Foundations
  - id: core
    title: Core
  - id: practitioner
    title: Practitioner
  - id: advanced
    title: Advanced
nodes:
  - id: git-setup
    title: Configure identity and init
    milestone: foundations
    minutes: 25
    requires: []
    summary: Set author name, email, and start a repo.
    why: Clean author metadata keeps contributions traceable.
    items:
      - type: command
        ref: git-config
        title: git-config
      - type: command
        ref: git-init
        title: git-init
      - type: command
        ref: git-status
        title: git-status
  - id: git-clone
    title: Clone and inspect remotes
    milestone: foundations
    minutes: 25
    requires: []
    summary: Clone repositories and check upstream URLs.
    why: Open-source work starts with cloning and forks.
    items:
      - type: command
        ref: git-clone
        title: git-clone
      - type: command
        ref: git-remote
        title: git-remote
      - type: command
        ref: git-fetch
        title: git-fetch
  - id: git-stage
    title: Stage and commit changes
    milestone: foundations
    minutes: 30
    requires:
      - git-setup
    summary: Record small, focused snapshots cleanly.
    why: Atomic commits make code review painless.
    items:
      - type: command
        ref: git-add
        title: git-add
      - type: command
        ref: git-commit
        title: git-commit
      - type: command
        ref: git-diff
        title: git-diff
      - type: workflow
        ref: start-a-project-and-push-to-github
        title: start a project and push to github
  - id: git-history
    title: Read logs and commits
    milestone: core
    minutes: 30
    requires:
      - git-stage
    summary: Inspect compact history and single commit diffs.
    why: Reading history answers why code exists.
    items:
      - type: command
        ref: git-log
        title: git-log
      - type: command
        ref: git-show
        title: git-show
      - type: command
        ref: git-shortlog
        title: git-shortlog
  - id: git-branching
    title: Create and switch branches
    milestone: core
    minutes: 35
    requires:
      - git-stage
    summary: Isolate features off main using git switch.
    why: Never stack unrelated PRs on the default branch.
    items:
      - type: command
        ref: git-branch
        title: git-branch
      - type: command
        ref: git-switch
        title: git-switch
      - type: command
        ref: git-checkout
        title: git-checkout
      - type: visual
        ref: branch-and-commit
        title: branch and commit
  - id: git-sync
    title: Pull and push safely
    milestone: core
    minutes: 35
    requires:
      - git-branching
    summary: Keep your fork and feature branch synchronized.
    why: Track upstream branches to push with one word.
    items:
      - type: command
        ref: git-pull
        title: git-pull
      - type: command
        ref: git-push
        title: git-push
      - type: command
        ref: git-fetch
        title: git-fetch
  - id: git-merge-flow
    title: Merge feature branches
    milestone: core
    minutes: 40
    requires:
      - git-branching
    summary: Understand fast-forward vs merge commits.
    why: Merge commits preserve branch context cleanly.
    items:
      - type: command
        ref: git-merge
        title: git-merge
      - type: visual
        ref: merge-fast-forward
        title: merge fast forward
      - type: visual
        ref: merge-no-ff
        title: merge no ff
      - type: workflow
        ref: feature-branch-workflow
        title: feature branch workflow
  - id: git-stash-clean
    title: Stash and clean WIP
    milestone: practitioner
    minutes: 35
    requires:
      - git-branching
    summary: Shelve uncommitted edits while switching tasks.
    why: Switch branches cleanly without messy WIP commits.
    items:
      - type: command
        ref: git-stash
        title: git-stash
      - type: command
        ref: git-clean
        title: git-clean
      - type: command
        ref: git-restore
        title: git-restore
  - id: git-rebase-flow
    title: Rebase cleanly onto main
    milestone: practitioner
    minutes: 45
    requires:
      - git-merge-flow
    summary: Replay branch commits for linear history.
    why: Many OSS projects ask you to rebase before merge.
    items:
      - type: command
        ref: git-rebase
        title: git-rebase
      - type: visual
        ref: rebase-onto-main
        title: rebase onto main
      - type: command
        ref: git-cherry-pick
        title: git-cherry-pick
      - type: visual
        ref: cherry-pick-hotfix
        title: cherry pick hotfix
  - id: git-undo
    title: Undo, revert and reset
    milestone: practitioner
    minutes: 45
    requires:
      - git-history
    summary: Choose revert for shared branches, reset locally.
    why: Rewriting pushed history breaks teammates clones.
    items:
      - type: command
        ref: git-revert
        title: git-revert
      - type: command
        ref: git-reset
        title: git-reset
      - type: visual
        ref: reset-hard-head
        title: reset hard head
      - type: workflow
        ref: undo-git-mistakes
        title: undo git mistakes
  - id: git-tags
    title: Tag releases and archives
    milestone: practitioner
    minutes: 30
    requires:
      - git-history
    summary: Mark version tags and export clean snapshots.
    why: Tags give users exact reproducible releases.
    items:
      - type: command
        ref: git-tag
        title: git-tag
      - type: command
        ref: git-archive
        title: git-archive
      - type: command
        ref: git-rm
        title: git-rm
  - id: git-rescue
    title: Rescue lost commits
    milestone: advanced
    minutes: 45
    requires:
      - git-undo
    summary: Recover commits after bad resets using reflog.
    why: Git rarely deletes committed work immediately.
    items:
      - type: command
        ref: git-reflog
        title: git-reflog
      - type: command
        ref: git-reset
        title: git-reset
      - type: command
        ref: git-switch
        title: git-switch
  - id: git-debug
    title: Blame and bisect regressions
    milestone: advanced
    minutes: 45
    requires:
      - git-history
    summary: Binary-search history to isolate a breaking commit.
    why: Bisect finds regressions across hundreds of commits.
    items:
      - type: command
        ref: git-blame
        title: git-blame
      - type: command
        ref: git-bisect
        title: git-bisect
      - type: workflow
        ref: find-the-commit-that-broke-it
        title: find the commit that broke it
  - id: git-multi
    title: Worktrees and subtrees
    milestone: advanced
    minutes: 40
    requires:
      - git-rebase-flow
    summary: Work on two branches side by side cleanly.
    why: Worktrees remove stashing when reviewing PRs.
    items:
      - type: command
        ref: git-worktree
        title: git-worktree
      - type: command
        ref: git-subtree
        title: git-subtree
      - type: command
        ref: git-status
        title: git-status
---
