import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const root = process.cwd();
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ca-ci-local-'));
console.log(`ci:local: copying tracked files to ${tmp}`);

try {
  const tracked = execFileSync('git', ['ls-files'], { encoding: 'utf8' })
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean);

  for (const rel of tracked) {
    const src = path.join(root, rel);
    if (!fs.existsSync(src)) continue;
    const dst = path.join(tmp, rel);
    fs.mkdirSync(path.dirname(dst), { recursive: true });
    fs.copyFileSync(src, dst);
  }

  console.log('ci:local: running npm ci...');
  execFileSync('npm', ['ci'], { cwd: tmp, stdio: 'inherit', shell: true });
  console.log('ci:local: running npm run verify...');
  execFileSync('npm', ['run', 'verify'], { cwd: tmp, stdio: 'inherit', shell: true });
  console.log('ci:local: PASSED');
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}
