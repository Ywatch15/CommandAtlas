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
const PORT = Number(process.env.E2E_REVIEW_PORT || 3096);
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

async function runAxe(page, label) {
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
    throw new Error(`Axe violations on ${label}:\n${summary}`);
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
  let offlineMode = false;

  try {
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    await context.addInitScript(() => {
      window.localStorage.setItem('ca_onboarding_done', '1');
    });
    const page = await context.newPage();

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
        consoleErrors.push(text);
      }
    });
    page.on('pageerror', (err) => pageErrors.push(err.message));

    // 1. Interview Prep: add a question to deck
    await page.goto(`${BASE_URL}/interview-prep/ssh`, { waitUntil: 'networkidle' });
    const expandBtn = page.locator('.qa-accordion-card button[aria-expanded]').first();
    await expandBtn.waitFor({ state: 'visible' });
    await expandBtn.click();
    const revealBtn = page
      .locator('main')
      .getByRole('button', { name: /Reveal answer/i })
      .first();
    await revealBtn.waitFor({ state: 'visible' });
    await revealBtn.click();
    const addToDeckBtn = page
      .locator('main')
      .getByRole('button', { name: /\+ Add to deck/i })
      .first();
    await addToDeckBtn.waitFor({ state: 'visible' });
    await addToDeckBtn.click();
    await page
      .locator('main')
      .getByRole('button', { name: /✓ In deck/i })
      .first()
      .waitFor({ state: 'visible' });

    // 2. Navigate to /review, run Axe, check 375px mobile overflow
    await page.goto(`${BASE_URL}/review`, { waitUntil: 'networkidle' });
    await page.locator('[data-testid="ca-review-card"]').waitFor({ state: 'visible' });
    await runAxe(page, '/review');

    await page.setViewportSize({ width: 375, height: 812 });
    const overflow = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
    }));
    assert.ok(
      overflow.scrollWidth <= overflow.innerWidth,
      `Mobile overflow on /review: ${overflow.scrollWidth} > ${overflow.innerWidth}`
    );

    // 3. Offline + keyboard-only review session (Space to flip, 3 for Good)
    await page.setViewportSize({ width: 1280, height: 800 });
    offlineMode = true;
    await context.setOffline(true);

    await page.keyboard.press('Space');
    await page.locator('[data-testid="ca-review-card-back"]').waitFor({ state: 'visible' });
    await page.keyboard.press('3');
    await page.locator('[data-testid="ca-review-summary"]').waitFor({ state: 'visible' });

    assert.equal(consoleErrors.length, 0, `Console errors: ${consoleErrors.join('; ')}`);
    assert.equal(pageErrors.length, 0, `Page errors: ${pageErrors.join('; ')}`);
    process.stdout.write('E2E Review Deck + Axe + Offline + Keyboard checks passed.\n');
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
