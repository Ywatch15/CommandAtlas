import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { parse as parseYaml } from 'yaml';
import {
  assembleCommand,
  decodeBuilderHash,
  encodeBuilderHash,
  parseCommand,
  quoteCmdValue,
  quotePowerShellValue,
  quoteShellValue,
} from '../../packages/shared/commandBuilder.js';
import discover from '../stages/01-discover.js';
import parse from '../stages/02-parse.js';
import validate from '../stages/03-validate.js';

const ROOT_DIR = path.resolve(import.meta.dirname, '..', '..');
const BUILDERS_DIR = path.join(ROOT_DIR, 'content', 'builders');

function extractFrontmatter(raw) {
  const m = raw.replace(/\r\n/g, '\n').match(/^---\n([\s\S]*?)\n---/);
  return m ? parseYaml(m[1]) : {};
}

function createMulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hasBalancedSingleQuotes(cmd) {
  let inSingle = false;
  for (let i = 0; i < cmd.length; i += 1) {
    if (!inSingle && cmd[i] === '\\' && cmd[i + 1] === "'") {
      i += 1;
      continue;
    }
    if (cmd[i] === "'") {
      inSingle = !inSingle;
    }
  }
  return !inSingle;
}

function hasUnquotedDoubleSpaces(cmd) {
  let inSingle = false;
  for (let i = 0; i < cmd.length - 1; i += 1) {
    if (cmd[i] === "'") {
      inSingle = !inSingle;
      continue;
    }
    if (!inSingle && cmd[i] === ' ' && cmd[i + 1] === ' ') {
      return true;
    }
  }
  return false;
}

describe('Command Builder — Assembler, Golden Examples, Validator & Properties', () => {
  it('handles shell quoting edge cases (spaces, $, embedded single quotes, empty, always/never)', () => {
    assert.equal(quoteShellValue('plain', 'auto'), 'plain');
    assert.equal(quoteShellValue('hello world', 'auto'), "'hello world'");
    assert.equal(quoteShellValue('$HOME', 'auto'), "'$HOME'");
    assert.equal(quoteShellValue("it's ok", 'auto'), "'it'\\''s ok'");
    assert.equal(quoteShellValue('', 'auto'), "''");
    assert.equal(quoteShellValue('plain', 'always'), "'plain'");
    assert.equal(quoteShellValue('hello world', 'never'), 'hello world');
  });

  it('clusters short booleans, handles joiners, requires, conflictsWith, and hash round-trip', () => {
    const builder = {
      command: 'demo',
      base: 'demo run',
      arguments: [
        { id: 'b', position: 1, quote: 'auto' },
        { id: 'a', position: 0, quote: 'always' },
      ],
      options: [
        { id: 'r', flag: '-r', label: 'recurse', takesValue: false },
        { id: 'n', flag: '-n', label: 'number', takesValue: false },
        { id: 'longOnly', long: '--dry-run', label: 'dry run', takesValue: false },
        {
          id: 'fmt',
          flag: '-f',
          long: '--format',
          label: 'format',
          takesValue: true,
          joiner: 'equals',
        },
        {
          id: 'inc',
          long: '--include',
          label: 'include',
          takesValue: true,
          joiner: 'space',
          requires: ['r'],
        },
        {
          id: 'alt',
          flag: '-x',
          label: 'alt',
          takesValue: false,
          conflictsWith: ['n'],
        },
      ],
    };

    const res = assembleCommand(builder, {
      n: true,
      longOnly: true,
      fmt: 'json',
      inc: '*.js',
      a: 'first',
      b: 'two words',
      alt: true,
    });

    assert.equal(
      res.command,
      "demo run -rn --dry-run --format=json --include '*.js' 'first' 'two words'"
    );
    assert.equal(res.appliedRequires.length, 1);
    assert.equal(res.appliedRequires[0].requiredId, 'r');
    assert.ok(res.disabledByConflict.alt);

    const hash = encodeBuilderHash({ r: true, fmt: 'json' });
    assert.deepEqual(decodeBuilderHash(hash, builder), { r: true, fmt: 'json' });
  });

  it('executes every example in every content/builders/*.md against assembleCommand', async () => {
    const files = (await fs.readdir(BUILDERS_DIR)).filter((f) => f.endsWith('.md'));
    assert.ok(files.length >= 5, `Expected >= 5 builder files, got ${files.length}`);

    let checkedExamples = 0;
    for (const file of files) {
      const raw = await fs.readFile(path.join(BUILDERS_DIR, file), 'utf8');
      const fm = extractFrontmatter(raw);
      assert.ok(Array.isArray(fm.examples) && fm.examples.length >= 3);
      for (const ex of fm.examples) {
        const { command } = assembleCommand(fm, ex.values || {});
        assert.equal(command, ex.expect, `Mismatch in ${file}: ${command} !== ${ex.expect}`);
        checkedExamples += 1;
      }
    }
    assert.ok(checkedExamples >= 15);
  });

  it('property test: 100 random selections produce balanced quotes, no double spaces, and deterministic output', async () => {
    const files = (await fs.readdir(BUILDERS_DIR)).filter((f) => f.endsWith('.md'));
    const builders = await Promise.all(
      files.map(async (f) =>
        extractFrontmatter(await fs.readFile(path.join(BUILDERS_DIR, f), 'utf8'))
      )
    );
    const sampleStrings = ['TODO', "it's $HOME", 'src/app dir', '*.ts', 'a;b', ''];
    const rng = createMulberry32(20261218);

    for (let i = 0; i < 100; i += 1) {
      const builder = builders[i % builders.length];
      const values = {};
      for (const opt of builder.options || []) {
        if (rng() > 0.5) {
          values[opt.id] = opt.takesValue
            ? sampleStrings[Math.floor(rng() * sampleStrings.length)]
            : true;
        }
      }
      for (const arg of builder.arguments || []) {
        if (arg.required || rng() > 0.4) {
          values[arg.id] = sampleStrings[Math.floor(rng() * sampleStrings.length)];
        }
      }

      const first = assembleCommand(builder, values);
      const second = assembleCommand(builder, values);
      assert.equal(first.command, second.command);
      assert.ok(hasBalancedSingleQuotes(first.command), `Unbalanced quote: ${first.command}`);
      assert.ok(!hasUnquotedDoubleSpaces(first.command), `Double space: ${first.command}`);
    }
  });

  it('validator rejects unknown slug, bad id ref, duplicate position, failing example, and < 3 examples', async () => {
    const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'ca-builder-val-'));
    try {
      await fs.mkdir(path.join(tmpDir, 'commands', 'linux'), { recursive: true });
      await fs.mkdir(path.join(tmpDir, 'categories'), { recursive: true });
      await fs.mkdir(path.join(tmpDir, 'builders'), { recursive: true });

      await fs.writeFile(
        path.join(tmpDir, 'categories', 'linux.md'),
        '---\nslug: linux\nname: Linux\ndescription: Linux tools\nparent: null\nstatus: draft\n---\n',
        'utf8'
      );

      const sections = [
        'What is it?',
        'Why does it exist?',
        'Syntax',
        'Flags',
        'Examples',
        'Real-World Scenarios',
        'When should it NOT be used?',
        'Alternatives',
        'How it works internally',
        'Performance Notes',
        'Security Notes',
        'Common Mistakes',
        'Best Practices',
        'Interview Questions',
        'Practice Problems',
        'References',
      ]
        .map((s) => `## ${s}\nBody text.\n`)
        .join('\n');

      await fs.writeFile(
        path.join(tmpDir, 'commands', 'linux', 'grep.md'),
        `---\nslug: grep\nname: grep\ncategory: linux\ndifficulty: beginner\nsupportedOS: [linux]\nsupportedShells: [bash]\nintentPhrases: ["search text"]\ntags: [search]\nrelatedCommands: []\nalternatives: []\nstatus: draft\n---\n${sections}`,
        'utf8'
      );

      await fs.writeFile(
        path.join(tmpDir, 'builders', 'grep.md'),
        `---
command: missing-cmd
base: grep
platforms: [unix]
status: draft
arguments:
  - id: p1
    position: 0
  - id: p2
    position: 0
options:
  - id: r
    flag: -r
    takesValue: false
    requires: [nope]
presets:
  - label: bad
    values:
      missingPresetId: true
examples:
  - values:
      r: true
    expect: "grep -wrong"
---
`,
        'utf8'
      );

      const ctx = { contentDir: tmpDir };
      await discover(ctx, {});
      await parse(ctx, {});
      await assert.rejects(
        () => validate(ctx, {}),
        (err) => {
          assert.equal(err.isValidationError, true);
          const rules = new Set(err.failures.map((f) => f.rule));
          assert.ok(rules.has('R01-slug-filename-match'));
          assert.ok(rules.has('R08-builder-command-exists'));
          assert.ok(rules.has('R19-builder-duplicate-position'));
          assert.ok(rules.has('R19-builder-unknown-ref'));
          assert.ok(rules.has('R19-builder-min-examples'));
          assert.ok(rules.has('R19-builder-example-mismatch'));
          return true;
        }
      );
    } finally {
      await fs.rm(tmpDir, { recursive: true, force: true });
    }
  });

  it('Stage 0: powershell and cmd styles quote properly, reject cmd double quotes, and support exclusiveGroup/choices/repeatable', () => {
    assert.equal(quotePowerShellValue("it's $home", 'auto'), "'it''s $home'");
    assert.deepEqual(quoteCmdValue('my folder', 'auto'), {
      ok: true,
      value: '"my folder"',
      error: null,
    });
    assert.equal(quoteCmdValue('bad"quote', 'auto').ok, false);

    const psBuilder = {
      command: 'get-childitem',
      base: 'Get-ChildItem',
      style: 'powershell',
      arguments: [{ id: 'path', position: 0, named: '-Path', label: 'Path' }],
      options: [
        { id: 'rec', flag: '-Recurse', takesValue: false, label: 'Recurse' },
        {
          id: 'depth',
          flag: '-Depth',
          takesValue: true,
          valueType: 'number',
          label: 'Depth',
        },
        {
          id: 'inc',
          flag: '-Include',
          takesValue: true,
          repeatable: true,
          label: 'Include',
        },
      ],
    };
    const psOut = assembleCommand(psBuilder, {
      rec: true,
      depth: '2',
      inc: ['*.js', '*.md'],
      path: 'my docs',
    });
    assert.equal(psOut.errors.length, 0);
    assert.equal(
      psOut.command,
      "Get-ChildItem -Recurse -Depth 2 -Include *.js -Include *.md -Path 'my docs'"
    );
    const parsedPs = parseCommand(psOut.command, psBuilder);
    assert.deepEqual(parsedPs.values, {
      rec: true,
      depth: '2',
      inc: ['*.js', '*.md'],
      path: 'my docs',
    });
    assert.equal(parsedPs.unmapped.length, 0);

    const cmdBuilder = {
      command: 'dir',
      base: 'dir',
      style: 'cmd',
      arguments: [{ id: 'target', position: 0, label: 'Target' }],
      options: [
        { id: 's', flag: '/s', takesValue: false, label: 'Subdirs' },
        { id: 'b', flag: '/b', takesValue: false, label: 'Bare' },
      ],
    };
    const cmdOut = assembleCommand(cmdBuilder, { s: true, b: true, target: 'C:\\My Files' });
    assert.equal(cmdOut.command, 'dir /s /b "C:\\My Files"');
    const cmdBad = assembleCommand(cmdBuilder, { target: 'bad"path' });
    assert.equal(cmdBad.errors.length, 1);

    const exBuilder = {
      command: 'demo',
      base: 'demo',
      options: [
        { id: 'a', flag: '-a', takesValue: false, exclusiveGroup: 'mode' },
        { id: 'b', flag: '-b', takesValue: false, exclusiveGroup: 'mode' },
        { id: 'fmt', long: '--format', takesValue: true, choices: ['json', 'yaml'] },
      ],
    };
    const exOut = assembleCommand(exBuilder, { a: true, b: true, fmt: 'xml' });
    assert.equal(exOut.values.b, false);
    assert.equal(exOut.errors.length, 1);
  });

  it('Stage 0: parse(assemble(x)) round-trips cleanly across all 5 existing builders', async () => {
    const files = (await fs.readdir(BUILDERS_DIR)).filter((f) => f.endsWith('.md'));
    for (const file of files) {
      const fm = extractFrontmatter(await fs.readFile(path.join(BUILDERS_DIR, file), 'utf8'));
      for (const ex of fm.examples || []) {
        const assembled = assembleCommand(fm, ex.values || {});
        const parsed = parseCommand(assembled.command, fm);
        assert.ok(parsed, `parseCommand returned null for ${file}: ${assembled.command}`);
        const reassembled = assembleCommand(fm, parsed.values);
        assert.equal(
          reassembled.command,
          assembled.command,
          `Round-trip mismatch in ${file}: ${reassembled.command} !== ${assembled.command}`
        );
      }
    }
  });
});
