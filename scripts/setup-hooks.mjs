import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

if (process.env.CI) {
  console.log('setup-hooks: skipped in CI');
  process.exit(0);
}

const gitDir = path.join(process.cwd(), '.git');
if (!fs.existsSync(gitDir)) {
  console.log('setup-hooks: skipped (no .git directory)');
  process.exit(0);
}

try {
  execFileSync('git', ['config', 'core.hooksPath', '.githooks'], { stdio: 'ignore' });
  console.log('setup-hooks: configured core.hooksPath=.githooks');
} catch {
  console.log('setup-hooks: skipped (git config unavailable)');
}
