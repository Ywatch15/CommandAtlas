import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  parseFlagsFromBody,
  buildCommandLookup,
  tokenizeShellCommand,
  splitPipeline,
  deconstructOneLiner,
} from '../lib/explain/deconstructor.js';

const MOCK_COMMANDS = [
  {
    slug: 'find',
    name: 'find',
    frontmatter: {
      slug: 'find',
      name: 'find',
      aliases: [],
      category: 'file-systems',
      difficulty: 'intermediate',
      summary: 'Search for files in a directory hierarchy.',
    },
    body: `## What is it?

Search for files in a directory hierarchy.

## Flags

| Flag / Expression | Description | Example |
| ----------------- | ----------- | ------- |
| \`-name <pattern>\` | Searches for files matching a case-sensitive glob pattern. | \`find . -name "*.log"\` |
| \`-type <c>\` | Restricts the search to a specific file type. | \`find . -type f\` |
`,
  },
  {
    slug: 'xargs',
    name: 'xargs',
    frontmatter: {
      slug: 'xargs',
      name: 'xargs',
      aliases: [],
      category: 'text-processing',
      difficulty: 'intermediate',
      summary: 'Build and execute command lines from standard input.',
    },
    body: `## What is it?

Build and execute command lines from standard input.

## Flags

| Flag | Description | Example |
| ---- | ----------- | ------- |
| \`-0\`, \`--null\` | Input items are terminated by a null character. | \`find . -print0 | xargs -0 rm\` |
| \`-P <num>\`, \`--max-procs\` | Run up to max-procs processes at a time. | \`xargs -P 4\` |
`,
  },
  {
    slug: 'grep',
    name: 'grep',
    frontmatter: {
      slug: 'grep',
      name: 'grep',
      aliases: ['egrep'],
      category: 'text-processing',
      difficulty: 'beginner',
      summary: 'Search for patterns in files or input streams.',
    },
    body: `## What is it?

Search for patterns in files or input streams.

## Flags

| Flag | Description | Example |
| ---- | ----------- | ------- |
| \`-i\` | Case-insensitive match | \`grep -i "error" app.log\` |
| \`-r\` / \`-R\` | Recursive search through directories | \`grep -r "TODO" ./src\` |
`,
  },
  {
    slug: 'rm',
    name: 'rm',
    frontmatter: {
      slug: 'rm',
      name: 'rm',
      aliases: [],
      category: 'file-systems',
      difficulty: 'beginner',
      summary: 'Remove files or directories.',
    },
    body: `## What is it?

Remove files or directories.

## Flags

| Flag | Description | Example |
| ---- | ----------- | ------- |
| \`-f\`, \`--force\` | Ignore nonexistent files and arguments, never prompt. | \`rm -f foo.txt\` |
| \`-r\`, \`-R\`, \`--recursive\` | Remove directories and their contents recursively. | \`rm -rf ./dir\` |
`,
  },
  {
    slug: 'kill',
    name: 'kill',
    frontmatter: {
      slug: 'kill',
      name: 'kill',
      aliases: [],
      category: 'processes',
      difficulty: 'beginner',
      summary: 'Send a signal to a process.',
    },
    body: `## What is it?

Send a signal to a process.

## Flags

| Flag | Description | Example |
| ---- | ----------- | ------- |
| \`-s <signal>\`, \`--signal\` | Specify the signal to send. | \`kill -s SIGKILL 1234\` |
| \`-<signal>\` | Shorthand signal by number or name. | \`kill -9 1234\` |
`,
  },
  {
    slug: 'git-commit',
    name: 'git commit',
    frontmatter: {
      slug: 'git-commit',
      name: 'git commit',
      aliases: [],
      category: 'git',
      difficulty: 'beginner',
      summary: 'Record changes to the repository.',
    },
    body: `## What is it?

Record changes to the repository.

## Flags

| Flag | Description | Example |
| ---- | ----------- | ------- |
| \`-m "message"\` | Set the commit message inline. | \`git commit -m "init"\` |
| \`--amend\` | Replace the most recent commit. | \`git commit --amend\` |
`,
  },
];

describe('Explain Command — Deconstructor Engine', () => {
  const lookup = buildCommandLookup(MOCK_COMMANDS);

  it('parses markdown flag tables into normalized flag entries', () => {
    const flags = parseFlagsFromBody(MOCK_COMMANDS[3].body);
    assert.equal(flags.length, 2);
    assert.deepEqual(flags[0].flags, ['-f', '--force']);
    assert.deepEqual(flags[1].flags, ['-r', '-R', '--recursive']);
  });

  it('tokenizes quotes safely without splitting operators inside quotes', () => {
    const tokens = tokenizeShellCommand('find . -name "*.log" | grep -i "a | b && c"');
    const ops = tokens.filter((t) => t.type === 'operator');
    assert.equal(ops.length, 1);
    assert.equal(ops[0].value, '|');
    const quotedWord = tokens.find((t) => t.value === 'a | b && c');
    assert.ok(quotedWord);
    assert.equal(quotedWord.quote, 'double');
  });

  it('splits pipelines on |, &&, ||, and ; while preserving operator metadata', () => {
    const tokens = tokenizeShellCommand('rm -f a && grep -i "x" b || kill -9 123; find .');
    const stages = splitPipeline(tokens);
    assert.equal(stages.length, 4);
    assert.equal(stages[0].operatorAfter.symbol, '&&');
    assert.equal(stages[1].operatorAfter.symbol, '||');
    assert.equal(stages[2].operatorAfter.symbol, ';');
    assert.equal(stages[3].operatorAfter, null);
  });

  it('deconstructs `find . -name "*.log" | xargs grep -i "error"` cleanly including delegated xargs command', () => {
    const result = deconstructOneLiner('find . -name "*.log" | xargs grep -i "error"', lookup);
    assert.equal(result.stages.length, 2);

    const stage1 = result.stages[0];
    assert.equal(stage1.command.matched, true);
    assert.equal(stage1.command.slug, 'find');
    const nameFlag = stage1.tokens.find((t) => t.raw === '-name');
    assert.ok(nameFlag);
    assert.equal(nameFlag.resolvedFlags[0].isRecognized, true);
    assert.match(nameFlag.resolvedFlags[0].description, /glob pattern/i);

    const stage2 = result.stages[1];
    assert.equal(stage2.command.slug, 'xargs');
    assert.equal(stage2.delegatedCommand?.slug, 'grep');
    const iFlag = stage2.tokens.find((t) => t.raw === '-i');
    assert.ok(iFlag);
    assert.equal(iFlag.resolvedFlags[0].isRecognized, true);
    assert.match(iFlag.resolvedFlags[0].description, /case-insensitive/i);
  });

  it('flags destructive commands and combined flags (-rf, --force, kill -9) with danger/warning', () => {
    const rmResult = deconstructOneLiner('rm -rf /tmp/test', lookup);
    assert.equal(rmResult.overallSeverity, 'danger');
    assert.equal(rmResult.stages[0].severity, 'danger');
    const rfToken = rmResult.stages[0].tokens.find((t) => t.raw === '-rf');
    assert.equal(rfToken.severity, 'danger');
    assert.equal(rfToken.resolvedFlags.length, 2);
    assert.equal(rfToken.resolvedFlags[0].flag, '-r');
    assert.equal(rfToken.resolvedFlags[1].flag, '-f');

    const killResult = deconstructOneLiner('kill -9 4242', lookup);
    assert.equal(killResult.overallSeverity, 'danger');
    assert.equal(killResult.stages[0].severity, 'danger');

    const forceResult = deconstructOneLiner('sudo git commit --force', lookup);
    assert.equal(forceResult.overallSeverity, 'warning');
    assert.equal(forceResult.stages[0].command.slug, 'git-commit');
    assert.equal(forceResult.stages[0].prefixTokens[0].text, 'sudo');
  });

  it('resolves aliases and provides graceful fallback labels for unrecognized commands and flags', () => {
    const aliasResult = deconstructOneLiner('egrep -i "warn" app.log', lookup);
    assert.equal(aliasResult.stages[0].command.matched, true);
    assert.equal(aliasResult.stages[0].command.slug, 'grep');

    const unknownResult = deconstructOneLiner('mycustomtool --mystery-flag input.txt', lookup);
    assert.equal(unknownResult.stages[0].command.matched, false);
    assert.equal(unknownResult.stages[0].command.slug, null);
    const flagTok = unknownResult.stages[0].tokens.find((t) => t.raw === '--mystery-flag');
    assert.equal(flagTok.kind, 'flag');
    assert.equal(flagTok.resolvedFlags[0].isRecognized, false);
  });

  it('resolves real generated pack commands accurately when available', () => {
    const packsDir = path.resolve(process.cwd(), 'apps/web/public/packs/commands');
    if (!fs.existsSync(packsDir)) return;

    const realCommands = fs
      .readdirSync(packsDir)
      .filter((f) => f.endsWith('.json'))
      .flatMap((f) => JSON.parse(fs.readFileSync(path.join(packsDir, f), 'utf8')).commands || []);

    const realLookup = buildCommandLookup(realCommands);
    const res = deconstructOneLiner('find . -name "*.log" | xargs grep -i "error"', realLookup);

    assert.equal(res.stages.length, 2);
    assert.equal(res.stages[0].command.slug, 'find');
    assert.equal(
      res.stages[0].tokens.find((t) => t.raw === '-name')?.resolvedFlags[0]?.isRecognized,
      true
    );
    assert.equal(res.stages[1].command.slug, 'xargs');
    assert.equal(res.stages[1].delegatedCommand?.slug, 'grep');
    assert.equal(
      res.stages[1].tokens.find((t) => t.raw === '-i')?.resolvedFlags[0]?.isRecognized,
      true
    );
  });

  it('returns explicit syntax error for operator-only input like `| && ;;;`', () => {
    const emptyRes = deconstructOneLiner('   ', lookup);
    assert.equal(emptyRes.hasInput, false);
    assert.equal(emptyRes.parseStatus, 'empty');
    assert.deepEqual(emptyRes.parseErrors, []);

    const opOnlyRes = deconstructOneLiner('| && ;;;', lookup);
    assert.equal(opOnlyRes.hasInput, true);
    assert.equal(opOnlyRes.parseStatus, 'error');
    assert.equal(opOnlyRes.stages.length, 0);
    assert.ok(opOnlyRes.parseErrors.length > 0);
    assert.ok(opOnlyRes.parseErrors.some((e) => e.code === 'OPERATOR_ONLY'));
  });

  it('detects and warns on dangling backslashes, leading/trailing pipes/chains, and unclosed quotes', () => {
    const trailingSlash = deconstructOneLiner('find . -name "*.log" \\', lookup);
    assert.ok(trailingSlash.parseErrors.some((e) => e.code === 'TRAILING_BACKSLASH'));

    // Escaped literal backslash should NOT trigger TRAILING_BACKSLASH
    const literalSlash = deconstructOneLiner('grep foo\\\\', lookup);
    assert.equal(
      literalSlash.parseErrors.some((e) => e.code === 'TRAILING_BACKSLASH'),
      false
    );

    const trailingPipe = deconstructOneLiner('find . |', lookup);
    assert.ok(trailingPipe.parseErrors.some((e) => e.code === 'TRAILING_OPERATOR'));
    assert.equal(trailingPipe.stages.length, 1);

    const leadingChain = deconstructOneLiner('&& rm -rf /tmp/x', lookup);
    assert.ok(leadingChain.parseErrors.some((e) => e.code === 'LEADING_OPERATOR'));
    assert.equal(leadingChain.stages.length, 1);

    const consecutiveOps = deconstructOneLiner('find . | && grep foo', lookup);
    assert.ok(consecutiveOps.parseErrors.some((e) => e.code === 'CONSECUTIVE_OPERATOR'));

    const unclosedDouble = deconstructOneLiner('grep -i "error app.log', lookup);
    assert.ok(unclosedDouble.parseErrors.some((e) => e.code === 'UNCLOSED_QUOTE'));

    const unclosedSingle = deconstructOneLiner("grep -i 'error app.log", lookup);
    assert.ok(unclosedSingle.parseErrors.some((e) => e.code === 'UNCLOSED_QUOTE'));
  });

  it('ignores operators inside single/double quotes and when backslash-escaped', () => {
    const escapedRes = deconstructOneLiner(
      'grep a\\|b\\;c\\&\\&d file.txt | find . -name "x||y;z"',
      lookup
    );
    assert.equal(escapedRes.parseErrors.length, 0);
    assert.equal(escapedRes.stages.length, 2);
    assert.equal(escapedRes.stages[0].command.slug, 'grep');
    assert.equal(escapedRes.stages[0].tokens[0].raw, 'a\\|b\\;c\\&\\&d');
    assert.equal(escapedRes.stages[1].command.slug, 'find');
    assert.equal(escapedRes.stages[1].tokens[2].raw, '"x||y;z"');
  });

  it('normalizes bundled flags (-rf) and key=value flags (--dry-run=false) preserving values', () => {
    const dryRunLookup = buildCommandLookup([
      ...MOCK_COMMANDS,
      {
        slug: 'kubectl-apply',
        name: 'kubectl apply',
        frontmatter: {
          slug: 'kubectl-apply',
          name: 'kubectl apply',
          category: 'kubernetes',
          difficulty: 'intermediate',
        },
        body: `## What is it?

Apply config.

## Flags

| Flag | Description | Example |
| ---- | ----------- | ------- |
| \`--dry-run\` | Preview changes without persisting them. | \`kubectl apply --dry-run=client\` |
`,
      },
    ]);

    const kvRes = deconstructOneLiner(
      'kubectl apply --dry-run=false -f manifest.yaml',
      dryRunLookup
    );
    const dryTok = kvRes.stages[0].tokens.find((t) => t.raw === '--dry-run=false');
    assert.ok(dryTok);
    assert.equal(dryTok.resolvedFlags[0].flag, '--dry-run');
    assert.equal(dryTok.resolvedFlags[0].isRecognized, true);
    assert.equal(dryTok.resolvedFlags[0].inlineArg, 'false');

    const unknownKvRes = deconstructOneLiner('grep --color=always "err" app.log', dryRunLookup);
    const colorTok = unknownKvRes.stages[0].tokens.find((t) => t.raw === '--color=always');
    assert.equal(colorTok.resolvedFlags[0].flag, '--color');
    assert.equal(colorTok.resolvedFlags[0].inlineArg, 'always');
    assert.equal(colorTok.resolvedFlags[0].isRecognized, false);
  });

  it('labels leading VAR=val (including quoted values) as env prefixes and tags redirects cleanly', () => {
    const res = deconstructOneLiner(
      'NODE_ENV=production LOG_MSG="a b" grep -i "error" < input.log >> out.log 2>&1 > err.log',
      lookup
    );
    assert.equal(res.stages.length, 1);
    const stage = res.stages[0];
    assert.equal(stage.command.slug, 'grep');
    assert.equal(stage.prefixTokens.length, 2);
    assert.equal(stage.prefixTokens[0].kind, 'env');
    assert.equal(stage.prefixTokens[0].text, 'NODE_ENV=production');
    assert.equal(stage.prefixTokens[1].kind, 'env');
    assert.equal(stage.prefixTokens[1].text, 'LOG_MSG="a b"');

    const redirects = stage.tokens.filter((t) => t.kind === 'redirect');
    assert.deepEqual(
      redirects.map((r) => r.raw),
      ['<', '>>', '2>&1', '>']
    );
    assert.equal(stage.overallSeverity ?? res.overallSeverity, 'warning');
  });
});
