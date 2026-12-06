export const replaceTextAcrossManyFiles = {
  engine: 'pipeline-strip',
  slug: 'replace-text-across-many-files',
  title: 'Replace Text Across Many Files Safely',
  subtitle:
    'Preview matches, scope exact text files, edit with .bak safety copies, and verify the diff.',
  category: 'text-processing',
  stages: [
    {
      id: 'grep-preview',
      stageNumber: 1,
      label: 'grep -rn',
      sublabel: 'Preview all hits',
      risk: 'safe',
      command: 'grep -rn --exclude-dir=.git --exclude-dir=node_modules "old-api.example.com" ./src',
      inputSample: './src (config files, source code, .git, binary assets)',
      outputSample:
        './src/app.conf:4:endpoint=https://old-api.example.com/v1\n./src/worker.yaml:12:upstream_host: old-api.example.com\n./src/README.md:19:# Legacy endpoint was old-api.example.com',
      output:
        './src/app.conf:4:endpoint=https://old-api.example.com/v1\n./src/worker.yaml:12:upstream_host: old-api.example.com\n./src/README.md:19:# Legacy endpoint was old-api.example.com',
      explanation:
        'Prints every filename, line number, and matching line before touching disk so you spot comments, docs, or partial-word false positives.',
      whatToLookFor:
        'Notice `./src/README.md` appeared—scoping Stage 2 strictly to `*.conf` and `*.yaml` prevents rewriting historical documentation comments.',
    },
    {
      id: 'find-scope',
      stageNumber: 2,
      label: 'find -print0',
      sublabel: 'Scope text files',
      risk: 'safe',
      command: 'find ./src -type f \\( -name "*.conf" -o -name "*.yaml" \\) -print0',
      inputSample: './src (mixed binary, markdown, and config files)',
      outputSample: './src/app.conf\\0./src/worker.yaml\\0',
      output: './src/app.conf\n./src/worker.yaml',
      explanation:
        'Restricts edits strictly to regular files matching your target extensions and emits NUL-delimited paths (`-print0`) so spaces in filenames never split.',
      whatToLookFor:
        'Drop `-print0` temporarily during preview to verify zero `.git/`, `node_modules/`, or binary files (`.png`, `.sqlite`) appear in the list.',
    },
    {
      id: 'xargs-batch',
      stageNumber: 3,
      label: 'xargs -0 -r',
      sublabel: 'Safe batching',
      risk: 'safe',
      command:
        'find ./src -type f \\( -name "*.conf" -o -name "*.yaml" \\) -print0 | xargs -0 -r grep -l "old-api.example.com"',
      inputSample: './src/app.conf\\0./src/worker.yaml\\0./src/unused.yaml\\0',
      outputSample: './src/app.conf\n./src/worker.yaml',
      output: './src/app.conf\n./src/worker.yaml',
      explanation:
        'Pairs `-0` with `find -print0` and `-r` (skip execution on empty input) to preview the exact subset of files that actually contain the target string.',
      whatToLookFor:
        'Only files that truly need editing are listed (`unused.yaml` is excluded), avoiding unnecessary `.bak` files and timestamp churn.',
    },
    {
      id: 'sed-backup',
      stageNumber: 4,
      label: 'sed -i.bak',
      sublabel: 'Edit with backups',
      risk: 'destructive',
      command:
        'find ./src -type f \\( -name "*.conf" -o -name "*.yaml" \\) -print0 | xargs -0 -r sed -i.bak \'s|old-api\\.example\\.com|new-api.example.com|g\'',
      inputSample: 'endpoint=https://old-api.example.com/v1\nupstream_host: old-api.example.com',
      outputSample:
        'endpoint=https://new-api.example.com/v1\nupstream_host: new-api.example.com\n(backups saved: ./src/app.conf.bak, ./src/worker.yaml.bak)',
      output:
        'Modified: ./src/app.conf (backup: ./src/app.conf.bak)\nModified: ./src/worker.yaml (backup: ./src/worker.yaml.bak)',
      explanation:
        'No space in `-i.bak` works identically on GNU/Linux and macOS/BSD `sed`, using `|` as delimiter to avoid escaping slashes and `\\.` to match literal dots.',
      whatToLookFor:
        'Confirm `.bak` files exist alongside every modified file before reviewing diffs—never delete `.bak` files until Stage 5 passes.',
      warning:
        'In-place sed overwrites files directly. Always preview with grep first and escape literal dots (`\\.`) so regex wildcards do not over-match.',
    },
    {
      id: 'diff-audit',
      stageNumber: 5,
      label: 'diff -u',
      sublabel: 'Verify exact diff',
      risk: 'safe',
      command: 'diff -u ./src/app.conf.bak ./src/app.conf',
      inputSample: './src/app.conf.bak vs ./src/app.conf',
      outputSample:
        '--- ./src/app.conf.bak  2026-12-06 22:10:01\n+++ ./src/app.conf      2026-12-06 22:12:44\n@@ -2,4 +2,4 @@\n mode=production\n-endpoint=https://old-api.example.com/v1\n+endpoint=https://new-api.example.com/v1\n timeout=30',
      output:
        '--- ./src/app.conf.bak  2026-12-06 22:10:01\n+++ ./src/app.conf      2026-12-06 22:12:44\n@@ -2,4 +2,4 @@\n mode=production\n-endpoint=https://old-api.example.com/v1\n+endpoint=https://new-api.example.com/v1\n timeout=30',
      explanation:
        'Reviews exact `-` and `+` line changes against the backup copy (or `git diff` inside a Git repo) before removing `.bak` files cleanly.',
      whatToLookFor:
        'Only the intended hostname line should show `-`/`+`. Once verified, preview with `find ./src -name "*.bak" -ls` and clean up with `-delete`.',
    },
  ],
};
