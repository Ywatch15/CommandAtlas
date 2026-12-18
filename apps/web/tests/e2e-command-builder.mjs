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
const PORT = Number(process.env.E2E_BUILDER_PORT || 3095);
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
      .map(
        (v) =>
          `${v.id} (${v.impact}): ${v.help} [${v.nodes.length} nodes]\n  ${v.nodes.map((n) => n.html).join('\n  ')}`
      )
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

    // 1. /build/grep: Axe = 0, presets fill form, toggle updates output, token hover highlights
    await page.goto(`${BASE_URL}/build/grep`, { waitUntil: 'networkidle' });
    await page.locator('[data-testid="ca-builder-output"]').waitFor({ state: 'visible' });
    await runAxe(page, '/build/grep');

    // Preset fills form
    await page.getByRole('button', { name: 'List files containing secret' }).click();
    const token1Text = await page.locator('[data-testid="ca-builder-token-1"]').textContent();
    assert.equal(token1Text.trim(), '-ril');

    // Token hover highlights matching option
    await page.locator('[data-testid="ca-builder-token-1"]').hover();
    await page.locator('[data-testid="ca-builder-token-explain"]').waitFor({ state: 'visible' });
    const highlightedCount = await page.locator('[data-highlighted="true"]').count();
    assert.ok(highlightedCount >= 1, 'Expected hovering token to highlight matching option');

    // Keyboard toggle with Space + 375px no horizontal scroll + network OFF
    const wholeWordCheckbox = page
      .locator('[data-option-id="whole-word"] input[type="checkbox"]')
      .first();
    await wholeWordCheckbox.focus();
    offlineMode = true;
    await context.setOffline(true);
    await page.keyboard.press('Space');
    const updatedToken1 = await page.locator('[data-testid="ca-builder-token-1"]').textContent();
    assert.ok(updatedToken1.includes('w'), `Expected -w in cluster, got ${updatedToken1}`);

    await page.setViewportSize({ width: 375, height: 812 });
    const overflow = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
    }));
    assert.ok(
      overflow.scrollWidth <= overflow.innerWidth,
      `Mobile overflow on /build/grep: ${overflow.scrollWidth} > ${overflow.innerWidth}`
    );

    // 2. Danger confirm flow on /build/find
    await page.setViewportSize({ width: 1280, height: 800 });
    offlineMode = false;
    await context.setOffline(false);
    await page.goto(`${BASE_URL}/build/find`, { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: 'Old temp files (danger)' }).click();
    const copyBtn = page.locator('[data-testid="ca-builder-copy-btn"]');
    assert.match(await copyBtn.textContent(), /Confirm Danger/i);
    await copyBtn.click();
    assert.match(await copyBtn.textContent(), /^Copy$/i);

    assert.equal(consoleErrors.length, 0, `Console errors: ${consoleErrors.join('; ')}`);
    assert.equal(pageErrors.length, 0, `Page errors: ${pageErrors.join('; ')}`);
    process.stdout.write(
      'E2E Command Builder + Axe + Offline + Keyboard + Danger checks passed.\n'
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
