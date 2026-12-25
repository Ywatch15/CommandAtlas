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
const PORT = Number(process.env.E2E_ROADMAPS_PORT || 3096);
const BASE_URL = process.env.E2E_BASE_URL || `http://127.0.0.1:${PORT}`;
const START_SERVER = process.env.E2E_START_SERVER !== '0';

function findBrowserLaunchOptions() {
  if (process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH) {
    return { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH, headless: true };
  }
  for (const p of [
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  ]) {
    if (fs.existsSync(p)) return { executablePath: p, headless: true };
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
  try {
    await waitForServer(`${BASE_URL}/`);
  } catch (err) {
    child.kill();
    throw err;
  }
  return child;
}

async function dismissOnboarding(page) {
  const dialog = page.locator('[role="dialog"][data-state="open"]');
  if (await dialog.isVisible({ timeout: 1200 }).catch(() => false)) {
    await page.keyboard.press('Escape');
    await dialog.waitFor({ state: 'hidden', timeout: 3000 }).catch(() => {});
  }
}

async function runAxe(page, label) {
  await page.addScriptTag({ content: axeSource });
  const results = await page.evaluate(async () => {
    return await window.axe.run(document, {
      runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] },
    });
  });
  const bad = results.violations.filter((v) => v.impact === 'critical' || v.impact === 'serious');
  if (bad.length > 0) {
    throw new Error(
      `Axe violations on ${label}:\n${bad
        .map(
          (v) =>
            `${v.id} (${v.impact}): ${v.help}\n` +
            v.nodes
              .slice(0, 5)
              .map((n) => `  - ${n.target.join(' ')} :: ${n.failureSummary?.split('\n')[1] || ''}`)
              .join('\n')
        )
        .join('\n')}`
    );
  }
}

async function main() {
  let server = null;
  if (START_SERVER) server = await startNextServer();

  const browser = await chromium.launch(findBrowserLaunchOptions());
  const consoleErrors = [];
  const pageErrors = [];

  try {
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await context.newPage();
    page.on('console', (msg) => {
      if (msg.type() === 'error' && !msg.text().includes('favicon')) consoleErrors.push(msg.text());
    });
    page.on('pageerror', (err) => pageErrors.push(String(err)));

    // 1. /roadmaps goal picker
    await page.goto(`${BASE_URL}/roadmaps`, { waitUntil: 'networkidle' });
    await dismissOnboarding(page);
    const pickerText = await page.textContent('body');
    assert.ok(pickerText.includes('Career roadmaps'), 'Expected Career roadmaps eyebrow');
    assert.ok(pickerText.includes('Backend Developer'), 'Expected Backend Developer roadmap');
    assert.ok(pickerText.includes('DevOps Engineer'), 'Expected DevOps Engineer roadmap');
    assert.ok(pickerText.includes('Linux Administrator'), 'Expected Linux Administrator roadmap');
    await runAxe(page, '/roadmaps');

    // 2. Open /roadmaps/backend, tick item in drawer, verify reload persists progress
    await page.goto(`${BASE_URL}/roadmaps/backend`, { waitUntil: 'networkidle' });
    await dismissOnboarding(page);
    await runAxe(page, '/roadmaps/backend');

    // Keyboard-only map navigation
    const firstNode = page.locator('#rm-node-shell-basics');
    await firstNode.focus();
    await page.keyboard.press('ArrowRight');
    const activeId = await page.evaluate(() => document.activeElement?.id || '');
    assert.ok(
      activeId.startsWith('rm-node-'),
      `Expected focus on another map node, got ${activeId}`
    );

    // Open node drawer, tick first item, reload and verify progress persists
    await firstNode.click();
    const drawer = page.locator('[role="dialog"]').first();
    await drawer.waitFor({ state: 'visible' });
    const firstCheckbox = drawer.locator('input[type="checkbox"]').first();
    await firstCheckbox.check();
    await page.waitForTimeout(250);
    await page.keyboard.press('Escape');

    await page.reload({ waitUntil: 'networkidle' });
    await dismissOnboarding(page);
    const afterReload = await page.textContent('body');
    assert.ok(afterReload.includes('In progress'), 'Expected In progress status after reload');

    // 3. Mobile 375px list layout: zero horizontal scroll
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto(`${BASE_URL}/roadmaps/backend`, { waitUntil: 'networkidle' });
    await dismissOnboarding(page);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth
    );
    assert.ok(overflow <= 1, `Horizontal overflow on 375px /roadmaps/backend: ${overflow}px`);

    assert.equal(pageErrors.length, 0, `Page errors:\n${pageErrors.join('\n')}`);
    assert.equal(consoleErrors.length, 0, `Console errors:\n${consoleErrors.join('\n')}`);
    console.log('E2E Roadmaps PASS (picker, detail, keyboard nav, progress persist, 375px, axe)');
  } finally {
    await browser.close();
    if (server) server.kill();
  }
}

main().catch((err) => {
  console.error('E2E Roadmaps FAIL:', err);
  process.exit(1);
});
