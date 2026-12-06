export const undoGitMistakes = {
  engine: 'state-map',
  slug: 'undo-git-mistakes',
  title: 'Undo Git Mistakes Safely',
  subtitle:
    'Match every Git mistake to the safest state transition and keep shared history intact.',
  category: 'git',
  states: [
    { id: 'working', label: 'Working Tree', sublabel: 'Unstaged edits on disk' },
    { id: 'staging', label: 'Staging Area', sublabel: 'git add index' },
    { id: 'local', label: 'Local Commit', sublabel: 'HEAD (unpushed)' },
    { id: 'remote', label: 'Shared Remote', sublabel: 'origin/main (pushed)' },
  ],
  transitions: [
    {
      id: 'unstage-file',
      fromState: 'staging',
      toState: 'working',
      reversible: true,
      label: 'Unstage Accidentally Added File',
      sublabel: 'git restore --staged .env',
      risk: 'safe',
      command: 'git restore --staged .env && git status -s',
      output: '?? .env\n M src/server.js',
      explanation:
        'Removes `.env` from the staging index while keeping the file and every local edit completely untouched on disk.',
      whatToLookFor:
        'In `git status -s`, `.env` moves from green `A  .env` (staged) back to `?? .env` (untracked) or red ` M` (unstaged), confirming it will not be included in your next commit.',
    },
    {
      id: 'discard-working',
      fromState: 'working',
      toState: 'local',
      reversible: false,
      label: 'Discard Uncommitted File Edits',
      sublabel: 'git restore config.yaml',
      risk: 'destructive',
      command: 'git diff config.yaml && git restore config.yaml && git status -s',
      output: '-port: 8080\n+port: 9999\n(config.yaml restored cleanly to HEAD)',
      explanation:
        'Overwrites uncommitted changes in `config.yaml` with the last committed version. Inspect with `git diff` first, or save a backup with `git stash push -m "wip"` if unsure.',
      whatToLookFor:
        'Read every `+` line in `git diff` before running `git restore`—anything shown there is permanently gone once restored.',
      warning:
        'Uncommitted edits discarded by `git restore` (without `--staged`) were never stored in Git and cannot be recovered from `git reflog`.',
    },
    {
      id: 'reset-soft',
      fromState: 'local',
      toState: 'staging',
      reversible: true,
      label: 'Undo Last Local Commit (Keep Changes)',
      sublabel: 'git reset --soft HEAD~1',
      risk: 'caution',
      command: 'git reset --soft HEAD~1 && git status -s',
      output: 'M  src/app.js\nA  src/health.js',
      explanation:
        'Moves your branch pointer back one commit while keeping all of that commit’s changes staged in the index, ready to edit, split, or recommit with a better message.',
      whatToLookFor:
        'Green staged indicators (`M `, `A `) in `git status -s` confirm zero work was lost—only use on *unpushed* local commits.',
    },
    {
      id: 'reset-hard',
      fromState: 'local',
      toState: 'local',
      reversible: false,
      label: 'Wipe Local Commit & Working Edits',
      sublabel: 'git reset --hard HEAD~1',
      risk: 'destructive',
      command: 'git status && git reset --hard HEAD~1',
      output: 'HEAD is now at c4d5e6f Add healthcheck endpoint',
      explanation:
        'Resets branch pointer, staging area, and working tree to `HEAD~1`. Never run on commits already pushed to a shared branch like `main`.',
      whatToLookFor:
        'Check `git status` first to verify zero untracked/uncommitted edits you care about; note the old commit hash (`git rev-parse --short HEAD`) in case you need `git reflog`.',
      warning:
        'Permanently destroys uncommitted edits in tracked files. Committed work can still be recovered via `git reflog`.',
    },
    {
      id: 'revert-pushed',
      fromState: 'remote',
      toState: 'remote',
      reversible: true,
      label: 'Undo an Already-Pushed Commit Safely',
      sublabel: 'git revert <hash>',
      risk: 'safe',
      command: 'git revert a1b2c3d --no-edit && git push',
      output:
        '[main 7e8f9a0] Revert "Broken billing change"\n 1 file changed, 2 insertions(+), 14 deletions(-)\nTo github.com:org/repo.git\n   a1b2c3d..7e8f9a0  main -> main',
      explanation:
        'Creates a brand-new inverse commit on top of `main` so shared public history is never rewritten and teammates pull cleanly without conflicts.',
      whatToLookFor:
        'Confirm the push advances `a1b2c3d..7e8f9a0` cleanly (fast-forward) with zero `--force` needed.',
    },
    {
      id: 'reflog-rescue',
      fromState: 'local',
      toState: 'local',
      reversible: true,
      label: 'Rescue Lost Commit After Bad Reset',
      sublabel: 'git reflog -> git switch -c',
      risk: 'safe',
      command: 'git reflog -n 8 && git switch -c recover-work 9f8e7d6',
      output:
        "c4d5e6f HEAD@{0}: reset: moving to HEAD~1\n9f8e7d6 HEAD@{1}: commit: Add billing retry logic\nc4d5e6f HEAD@{2}: commit: Add healthcheck endpoint\nSwitched to a new branch 'recover-work'",
      explanation:
        'Reads Git’s local chronological `HEAD` log and creates a safe recovery branch pointing directly at the orphaned commit hash without overwriting your current branch.',
      whatToLookFor:
        'Locate the `HEAD@{N}` entry right *before* the accidental `reset:` or `rebase:` line, verify its commit message, and branch off that hash.',
    },
  ],
};
