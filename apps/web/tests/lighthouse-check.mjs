/* global window */
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright-core');

const WEB_DIR = path.resolve(import.meta.dirname, '..');
const PORT = Number(process.env.LH_PORT || 3097);
const BASE_URL = process.env.LH_BASE_URL || `http://127.0.0.1:${PORT}`;

function findBrowserExecutable() {
  if (process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH) {
    return process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH;
  }
  for (const p of [
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  ]) {
    if (fs.existsSync(p)) return p;
  }
  return undefined;
}

async function waitForServer(url, timeoutMs = 45000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 400));
  }
  throw new Error(`Timed out waiting for ${url}`);
}

async function main() {
  const nextBin = require.resolve('next/dist/bin/next');
  const server = spawn(
    process.execPath,
    [nextBin, 'start', '-p', String(PORT), '-H', '127.0.0.1'],
    { cwd: WEB_DIR, stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env } }
  );

  const exe = findBrowserExecutable();
  const browser = await chromium.launch({
    ...(exe ? { executablePath: exe } : {}),
    headless: true,
  });

  try {
    await waitForServer(`${BASE_URL}/`);
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await context.newPage();

    for (const route of ['/', '/command/grep']) {
      await page.addInitScript(() => {
        window.__lcp = 0;
        window.__cls = 0;
        try {
          new PerformanceObserver((list) => {
            for (const entry of list.getEntries()) {
              window.__lcp = entry.startTime;
            }
          }).observe({ type: 'largest-contentful-paint', buffered: true });
          new PerformanceObserver((list) => {
            for (const entry of list.getEntries()) {
              if (!entry.hadRecentInput) window.__cls += entry.value;
            }
          }).observe({ type: 'layout-shift', buffered: true });
        } catch {
          // ignore unsupported observers
        }
      });

      await page.goto(`${BASE_URL}${route}`, { waitUntil: 'networkidle' });
      await page.waitForTimeout(300);

      const metrics = await page.evaluate(() => {
        const nav = performance.getEntriesByType('navigation')[0];
        return {
          lcpMs: Math.round(window.__lcp || 0),
          cls: Number((window.__cls || 0).toFixed(4)),
          ttfbMs: nav ? Math.round(nav.responseStart) : 0,
        };
      });

      const lcpOk = metrics.lcpMs < 2500;
      const clsOk = metrics.cls < 0.05;
      process.stdout.write(
        `[Lighthouse-style budget report] ${route}: LCP=${metrics.lcpMs}ms (${lcpOk ? 'PASS' : 'WARN'} <2500ms), CLS=${metrics.cls} (${clsOk ? 'PASS' : 'WARN'} <0.05), TTFB=${metrics.ttfbMs}ms\n`
      );
    }
  } finally {
    await browser.close();
    server.kill();
  }
}

main().catch((err) => {
  process.stderr.write(`Lighthouse report error (non-blocking): ${err.message}\n`);
  process.exit(0);
});
