import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const swPath = path.resolve(__dirname, '../public/sw.js');

if (!fs.existsSync(swPath)) {
  process.exit(0);
}

let gitSha = 'local';
try {
  gitSha = execSync('git rev-parse --short HEAD', { stdio: ['ignore', 'pipe', 'ignore'] })
    .toString()
    .trim();
} catch {
  // fallback to local
}

const stamp = `${gitSha}-${Date.now().toString(36)}`;
const src = fs.readFileSync(swPath, 'utf8');
const next = src.replace(/const CACHE_VERSION = '[^']*';/, `const CACHE_VERSION = '${stamp}';`);

if (next !== src) {
  fs.writeFileSync(swPath, next, 'utf8');
  console.log(`Stamped SW cache version: commandatlas-${stamp}`);
}
