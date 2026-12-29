import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

let ok = true;

// 1. Git hooks active
let hooksPath = '';
try {
  hooksPath = execFileSync('git', ['config', '--get', 'core.hooksPath'], {
    encoding: 'utf8',
  }).trim();
} catch {
  hooksPath = '';
}
const hooksOk = hooksPath === '.githooks';
console.log(`${hooksOk ? '✓' : '✗'} git hooksPath: ${hooksPath || '(unset)'} (expected .githooks)`);
if (!hooksOk) ok = false;

// 2. Node version matches .nvmrc
const nvmrcPath = path.join(process.cwd(), '.nvmrc');
const expectedMajor = fs.existsSync(nvmrcPath)
  ? fs.readFileSync(nvmrcPath, 'utf8').trim().replace(/^v/, '').split('.')[0]
  : '';
const actualMajor = process.versions.node.split('.')[0];
const nodeOk = !expectedMajor || actualMajor === expectedMajor;
console.log(
  `${nodeOk ? '✓' : '✗'} node version: v${process.versions.node} (expected major ${expectedMajor || 'any'})`
);
if (!nodeOk) ok = false;

// 3. Working tree EOL check on tracked source files
let crlfCount = 0;
try {
  const eolOut = execFileSync(
    'git',
    ['ls-files', '--eol', '--', 'apps/web/src', 'apps/server', 'packages', 'scripts', '.githooks'],
    { encoding: 'utf8' }
  );
  for (const line of eolOut.split('\n')) {
    if (line.includes('w/crlf')) crlfCount += 1;
  }
} catch {
  // ignore if git fails
}
const eolOk = crlfCount === 0;
console.log(`${eolOk ? '✓' : '✗'} working tree LF check: ${crlfCount} CRLF file(s)`);
if (!eolOk) ok = false;

if (!ok) {
  console.error('\ndoctor failed — run `npm run prepare` and/or `git add --renormalize .`.');
  process.exit(1);
}
console.log('\ndoctor passed.');
