/* global window, document */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright-core');
const axeSource = fs.readFileSync(require.resolve('axe-core'), 'utf8');

const WEB_DIR = path.resolve(import.meta.dirname, '..');
const PORT = Number(process.env.E2E_PORT || 3098);
const BASE_URL = process.env.E2E_BASE_URL || `http://127.0.0.1:${PORT}`;
const START_SERVER = process.env.E2E_START_SERVER !== '0';

const SMOKE_ROUTES = [
  '/',
  '/command/grep',
  '/search',
  '/errors',
  '/errors/err-ssh-permission-denied-publickey',
  '/how/how-connect-to-remote-computer-over-ssh',
  '/workflow/feature-branch-workflow',
  '/interview-prep/all',
  '/practice/all',
];

const VIEWPORTS = [375, 768, 1024, 1440];

function findBrowserLaunchOptions() {
  if (process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH) {
    return { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH, headless: true };
  }
  const winPaths = [
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  ];
  for (const p of winPaths) {
    if (fs.existsSync(p)) {
      return { executablePath: p, headless: true };
    }
  }
  return { headless: true };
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

async function startNextServer() {
  const nextBin = require.resolve('next/dist/bin/next');
  const child = spawn(process.execPath, [nextBin, 'start', '-p', String(PORT), '-H', '127.0.0.1'], {
    cwd: WEB_DIR,
    stdio: ['ignore', 'pipe', 'pipe'],
    env: { ...process.env },
  });
  let stderr = '';
  child.stderr.on('data', (chunk) => {
    stderr += chunk.toString();
  });
  try {
    await waitForServer(`${BASE_URL}/`);
  } catch (err) {
    child.kill();
    throw new Error(`${err.message}\n${stderr}`);
  }
  return child;
}

async function runAxe(page, route) {
  await page.addScriptTag({ content: axeSource });
  const results = await page.evaluate(async () => {
    return await window.axe.run(document, {
      runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] },
    });
  });
  const bad = results.violations.filter((v) => v.impact === 'critical' || v.impact === 'serious');
  if (bad.length > 0) {
    const summary = bad
      .map((v) => `${v.id} (${v.impact}): ${v.help} [${v.nodes.length} nodes]`)
      .join('\n');
    throw new Error(`Axe violations on ${route}:\n${summary}`);
  }
}

async function main() {
  let server = null;
  if (START_SERVER) {
    server = await startNextServer();
  }

  const browser = await chromium.launch(findBrowserLaunchOptions());
  const consoleErrors = [];
  const pageErrors = [];

  try {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    await context.addInitScript(() => {
      window.localStorage.setItem('ca_onboarding_done', '1');
    });
    const page = await context.newPage();

    let offlineMode = false;
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        const text = msg.text();
        if (
          offlineMode &&
          (text.includes('ERR_INTERNET_DISCONNECTED') ||
            text.includes('Failed to fetch RSC payload'))
        ) {
          return;
        }
        consoleErrors.push(`${page.url()}: ${text}`);
      }
    });
    page.on('pageerror', (err) => {
      pageErrors.push(`${page.url()}: ${err.message}`);
    });

    for (const route of SMOKE_ROUTES) {
      await page.goto(`${BASE_URL}${route}`, { waitUntil: 'networkidle' });
      const h1Count = await page.locator('h1').count();
      assert.ok(h1Count >= 1, `Expected <h1> on ${route}`);

      await page.setViewportSize({ width: 1440, height: 900 });
      await runAxe(page, route);

      for (const width of VIEWPORTS) {
        await page.setViewportSize({ width, height: 840 });
        const overflow = await page.evaluate(() => ({
          scrollWidth: document.documentElement.scrollWidth,
          innerWidth: window.innerWidth,
        }));
        assert.ok(
          overflow.scrollWidth <= overflow.innerWidth,
          `Horizontal overflow on ${route} at ${width}px: ${overflow.scrollWidth} > ${overflow.innerWidth}`
        );
      }
    }

    // Offline check on / (after search index is loaded)
    await page.setViewportSize({ width: 1280, height: 800 });
    await Promise.all([
      page.waitForResponse((res) => res.url().includes('global.search-index.json') && res.ok()),
      page.goto(`${BASE_URL}/`, { waitUntil: 'load' }),
    ]);
    offlineMode = true;
    await context.setOffline(true);
    await page.locator('#ca-error-decoder-input').fill('Permission denied (publickey).');
    await page
      .locator('a[href="/errors/err-ssh-permission-denied-publickey"]')
      .first()
      .waitFor({ state: 'visible', timeout: 8000 });

    assert.equal(consoleErrors.length, 0, `Console errors: ${consoleErrors.join(' | ')}`);
    assert.equal(pageErrors.length, 0, `Page errors: ${pageErrors.join(' | ')}`);

    process.stdout.write(
      `Smoke E2E passed (${SMOKE_ROUTES.length} routes x ${VIEWPORTS.length} viewports + axe + offline).\n`
    );
  } finally {
    await browser.close();
    if (server) {
      server.kill();
    }
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
