#!/usr/bin/env node
/**
 * split-tasks.js — Splits pasted multi-file markdown blocks (delimited by `FILE: ...`)
 * into individual files under content/tasks/<category>/<slug>.md or content/workflows/<slug>.md.
 *
 * Usage:
 *   node scripts/split-tasks.js <input-file> [--type task|workflow]
 */
import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
let type = 'task';
let inputFile = null;

for (let i = 0; i < args.length; i += 1) {
  if (args[i] === '--type' && args[i + 1]) {
    type = args[i + 1];
    i += 1;
  } else if (!args[i].startsWith('--') && !inputFile) {
    inputFile = args[i];
  }
}

if (!inputFile || !['task', 'workflow'].includes(type)) {
  console.error('Usage: node scripts/split-tasks.js <input-file> [--type task|workflow]');
  process.exit(1);
}

const raw = fs.readFileSync(path.resolve(inputFile), 'utf8');
const commandsDir = path.resolve('content/commands');
const knownCommands = new Set();
if (fs.existsSync(commandsDir)) {
  for (const cat of fs.readdirSync(commandsDir, { withFileTypes: true })) {
    if (!cat.isDirectory()) continue;
    for (const f of fs.readdirSync(path.join(commandsDir, cat.name))) {
      if (f.endsWith('.md')) knownCommands.add(f.replace(/\.md$/, ''));
    }
  }
}

const blocks = raw.split(/^FILE:\s+/m).filter((b) => b.trim());
const missingCommands = new Set();
let written = 0;

for (const block of blocks) {
  const lines = block.replace(/\r\n/g, '\n').split('\n');
  lines.shift(); // drop FILE: path line
  let body = lines.join('\n').trimStart();
  body = body.replace(/^Markdown\s*\n+/, '');
  // Strip auto-linked URLs like [https://example.com](https://example.com) -> https://example.com
  body = body.replace(/\[(https?:\/\/[^\]]+)\]\(\1\)/g, '$1');

  const slugMatch = body.match(/^slug:\s*([^\s\n]+)/m);
  const catMatch = body.match(/^category:\s*([^\s\n]+)/m);
  if (!slugMatch) continue;
  const slug = slugMatch[1].trim();

  if (type === 'workflow' && slug.startsWith('how-')) {
    console.error(`ERROR: workflow slug "${slug}" must NOT start with "how-"`);
    process.exit(1);
  }
  if (type === 'task' && !slug.startsWith('how-')) {
    console.error(`ERROR: task slug "${slug}" must start with "how-"`);
    process.exit(1);
  }

  // Track missing commands
  if (type === 'workflow') {
    const stepCmds = [...body.matchAll(/^\s*-\s*command:\s*([^\s\n]+)/gm)].map((m) => m[1].trim());
    for (const c of stepCmds) {
      if (!knownCommands.has(c)) missingCommands.add(c);
    }
  } else {
    const cmdLine = body.match(/^commands:\s*\[([^\]]*)\]/m);
    if (cmdLine) {
      for (const c of cmdLine[1]
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)) {
        if (!knownCommands.has(c)) missingCommands.add(c);
      }
    }
  }

  const outPath =
    type === 'workflow'
      ? path.resolve('content/workflows', `${slug}.md`)
      : path.resolve('content/tasks', catMatch ? catMatch[1].trim() : 'linux', `${slug}.md`);

  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, `${body.trimEnd()}\n`, 'utf8');
  written += 1;
}

console.log(`Wrote ${written} ${type} file(s).`);
if (missingCommands.size > 0) {
  console.log(`MISSING COMMANDS: ${[...missingCommands].sort().join(', ')}`);
}
