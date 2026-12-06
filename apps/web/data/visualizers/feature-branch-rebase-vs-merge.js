export const featureBranchRebaseVsMerge = {
  engine: 'state-map',
  slug: 'feature-branch-rebase-vs-merge',
  title: 'Feature Branch: Rebase vs Merge & Force-With-Lease',
  subtitle: 'Track branch transitions from creation to syncing with main and safe integration.',
  category: 'git',
  states: [
    { id: 'main', label: 'main', sublabel: 'Protected deployable branch' },
    { id: 'feature', label: 'feat/* (Local)', sublabel: 'Private work branch' },
    { id: 'remote-feat', label: 'origin/feat/*', sublabel: 'Published PR branch' },
    { id: 'merged', label: 'Integrated', sublabel: 'Live on origin/main' },
  ],
  transitions: [
    {
      id: 'create-branch',
      fromState: 'main',
      toState: 'feature',
      reversible: true,
      label: 'Branch Off Fresh main',
      sublabel: 'git switch -c feat/health',
      risk: 'safe',
      command: 'git switch main && git pull --ff-only && git switch -c feat/health',
      output: "Already up to date.\nSwitched to a new branch 'feat/health'",
      explanation:
        'Fast-forwards local `main` first (`--ff-only` avoids accidental merge commits on `main`) and opens an isolated feature branch.',
      whatToLookFor:
        'If `git pull --ff-only` fails, you accidentally committed directly to local `main`—move those commits to a feature branch before pulling.',
    },
    {
      id: 'rebase-main',
      fromState: 'feature',
      toState: 'feature',
      reversible: true,
      label: 'Replay Commits Onto Latest main',
      sublabel: 'git rebase origin/main',
      risk: 'caution',
      command: 'git fetch origin && git rebase origin/main',
      output:
        'Auto-merging src/routes.js\nSuccessfully rebased and updated refs/heads/feat/health.',
      explanation:
        'Replays your private feature commits cleanly on top of the latest `origin/main` so history stays linear and conflicts are resolved before PR review.',
      whatToLookFor:
        'If a conflict pauses rebase, fix the file, run `git add <file> && git rebase --continue`, or cancel cleanly anytime with `git rebase --abort`. Never rebase a shared branch.',
    },
    {
      id: 'push-lease',
      fromState: 'feature',
      toState: 'remote-feat',
      reversible: false,
      label: 'Update Rebased PR Branch Safely',
      sublabel: 'git push --force-with-lease',
      risk: 'destructive',
      command: 'git push --force-with-lease origin feat/health',
      output:
        'To github.com:org/repo.git\n + 3a4b5c6...8d9e0f1 feat/health -> feat/health (forced update)',
      explanation:
        'Updates your already-pushed PR branch after rebasing while verifying that `origin/feat/health` still matches what you last fetched.',
      whatToLookFor:
        'If Git rejects with `[rejected] (stale info)`, someone else pushed to your PR branch—run `git fetch` and inspect before overwriting their commits.',
      warning:
        'Never use bare `git push --force` on any branch someone else might touch; always use `--force-with-lease`.',
    },
    {
      id: 'merge-no-ff',
      fromState: 'remote-feat',
      toState: 'merged',
      reversible: true,
      label: 'Merge Approved Feature Into main',
      sublabel: 'git merge --no-ff',
      risk: 'caution',
      command:
        'git switch main && git pull --ff-only && git merge --no-ff feat/health && git push origin main && git branch -d feat/health',
      output:
        "Merge made by the 'ort' strategy.\n src/health.js | 28 ++++++++++++++++++++++++++++\n 1 file changed, 28 insertions(+)\nDeleted branch feat/health (was 8d9e0f1).",
      explanation:
        'Creates an explicit merge commit grouping the feature cleanly on `main` and deletes the merged local branch safely (`-d` refuses to delete unmerged work).',
      whatToLookFor:
        'Confirm `git log --oneline --graph -n 5` shows the clean feature merge on `main` and `git status` reports your branch is up to date with `origin/main`.',
    },
  ],
};
