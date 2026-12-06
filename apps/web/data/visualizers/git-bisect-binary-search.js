export const gitBisectBinarySearch = {
  engine: 'state-map',
  slug: 'git-bisect-binary-search',
  title: 'Git Bisect Binary Search',
  subtitle:
    'Halve hundreds of commits per step to pinpoint the exact first bad commit mathematically.',
  category: 'git',
  states: [
    { id: 'bounds', label: 'Set Bounds', sublabel: '1 bad + 1 good commit' },
    { id: 'midpoint', label: 'Midpoint Check', sublabel: 'Test & halve range' },
    { id: 'culprit', label: 'First Bad Commit', sublabel: 'Isolated hash' },
    { id: 'restored', label: 'Branch Restored', sublabel: 'git bisect reset' },
  ],
  transitions: [
    {
      id: 'start-bounds',
      fromState: 'bounds',
      toState: 'midpoint',
      reversible: true,
      label: 'Start Bisect With Known Good & Bad',
      sublabel: 'git bisect start / bad / good',
      risk: 'safe',
      command: 'git bisect start && git bisect bad HEAD && git bisect good v2.1.0',
      output:
        'Bisecting: 64 revisions left to test after this (roughly 6 steps)\n[9e2a4b1c] Refactor session cookie middleware',
      explanation:
        'Bounds the regression window between a broken commit (`HEAD`) and a known-good tag/hash (`v2.1.0`), checking out the exact midpoint automatically.',
      whatToLookFor:
        'Even 1,000 commits take at most 10 checks (`log2(N)`). Ensure `git status` is clean before starting so uncommitted edits do not taint midpoint tests.',
    },
    {
      id: 'mark-step',
      fromState: 'midpoint',
      toState: 'midpoint',
      reversible: true,
      label: 'Automate Midpoint Checks With Test Command',
      sublabel: 'git bisect run npm test',
      risk: 'safe',
      command: 'git bisect run npm test',
      output:
        'running npm test\n...\n7a8b9c0d1e2f3a4b5c6d7e8f9a0b1c2d3e4f5a6b is the first bad commit\ncommit 7a8b9c0d1e2f3a4b5c6d7e8f9a0b1c2d3e4f5a6b\nAuthor: Alex <alex@example.com>\nDate:   Thu Dec 3 14:18:02 2026 +0530\n\n    Switch token expiry check to milliseconds',
      explanation:
        'Runs your test command at every midpoint automatically: exit `0` marks `good`, exit `1–127` (except `125`) marks `bad`, and exit `125` tells Git to skip an unbuildable commit.',
      whatToLookFor:
        'Watch for `<hash> is the first bad commit` at the end. For manual tests, run `git bisect good`, `git bisect bad`, or `git bisect skip` at each midpoint.',
    },
    {
      id: 'inspect-culprit',
      fromState: 'midpoint',
      toState: 'culprit',
      reversible: true,
      label: 'Inspect Exact Breaking Diff & Authorship',
      sublabel: 'git diff <hash>^ <hash>',
      risk: 'safe',
      command: 'git diff 7a8b9c0^ 7a8b9c0 -- src/auth.js && git blame -L 40,48 src/auth.js',
      output:
        '@@ -41,5 +41,5 @@ export function isExpired(token) {\n   const now = Math.floor(Date.now() / 1000);\n-  return token.exp <= now;\n+  return token.exp <= now * 1000;\n }',
      explanation:
        'Displays the exact patch introduced by the culprit commit so you understand *why* it was written and fix the bug without breaking the original intent.',
      whatToLookFor:
        'Inspect unit tests and surrounding lines in the same commit—sometimes the fix is a 1-line bugfix, other times `git revert 7a8b9c0` is safest.',
    },
    {
      id: 'bisect-reset',
      fromState: 'culprit',
      toState: 'restored',
      reversible: true,
      label: 'Exit Bisect & Return to Branch',
      sublabel: 'git bisect reset',
      risk: 'safe',
      command: 'git bisect reset && git status -sb',
      output:
        "Previous HEAD position was 7a8b9c0 Switch token expiry check to milliseconds\nSwitched to branch 'main'\n## main...origin/main",
      explanation:
        'Cleans up bisect metadata and returns your repository from detached `HEAD` straight back to your original branch.',
      whatToLookFor:
        'Always verify `git status -sb` shows your real branch name (`## main`) before editing files or committing the fix.',
    },
  ],
};
