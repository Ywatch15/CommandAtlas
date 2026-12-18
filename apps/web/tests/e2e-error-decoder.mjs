/* global window, document */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright-core');
const axePath = require.resolve('axe-core');
const axeSource = fs.readFileSync(axePath, 'utf8');

const WEB_DIR = path.resolve(import.meta.dirname, '..');
const PORT = Number(process.env.E2E_PORT || 3099);
const BASE_URL = process.env.E2E_BASE_URL || `http://127.0.0.1:${PORT}`;
const START_SERVER = process.env.E2E_START_SERVER !== '0';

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

async function dismissOnboardingIfOpen(page) {
  const overlay = page.locator('.ca-dialog-overlay');
  if ((await overlay.count()) > 0) {
    await page.keyboard.press('Escape');
    await overlay.waitFor({ state: 'hidden', timeout: 3000 }).catch(() => {});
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

  try {
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    await context.addInitScript(() => {
      window.localStorage.setItem('ca_onboarding_done', '1');
    });
    const page = await context.newPage();

    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        consoleErrors.push(msg.text());
      }
    });
    page.on('pageerror', (err) => {
      pageErrors.push(err.message);
    });

    // 1. Home page: paste error -> decode -> open /errors/[slug]
    await Promise.all([
      page.waitForResponse((res) => res.url().includes('global.search-index.json') && res.ok()),
      page.goto(`${BASE_URL}/`, { waitUntil: 'load' }),
    ]);
    await dismissOnboardingIfOpen(page);
    const homeInput = page.locator('#ca-error-decoder-input');
    await homeInput.waitFor({ state: 'visible' });
    await homeInput.fill('Permission denied (publickey).');
    const homeMatch = page.locator('a[href="/errors/err-ssh-permission-denied-publickey"]').first();
    await homeMatch.waitFor({ state: 'visible', timeout: 10000 });
    await homeMatch.click();
    await page.waitForURL('**/errors/err-ssh-permission-denied-publickey');
    await page.locator('h1').waitFor({ state: 'visible' });
    const h1Text = await page.locator('h1').textContent();
    assert.match(h1Text, /Permission denied \(publickey\)/i);

    // 2. Axe accessibility check on /errors/[slug]
    await runAxe(page, '/errors/err-ssh-permission-denied-publickey');

    // 3. Mobile 375px horizontal overflow check on /errors/[slug] and /
    await page.setViewportSize({ width: 375, height: 812 });
    const errOverflow = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
    }));
    assert.ok(
      errOverflow.scrollWidth <= errOverflow.innerWidth,
      `Mobile overflow on /errors/[slug]: ${errOverflow.scrollWidth} > ${errOverflow.innerWidth}`
    );

    await page.goto(`${BASE_URL}/`, { waitUntil: 'networkidle' });
    const homeOverflow = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
    }));
    assert.ok(
      homeOverflow.scrollWidth <= homeOverflow.innerWidth,
      `Mobile overflow on /: ${homeOverflow.scrollWidth} > ${homeOverflow.innerWidth}`
    );

    await page.setViewportSize({ width: 1280, height: 800 });

    // 4. Search page: paste error -> decode -> open /errors/[slug]
    await page.goto(`${BASE_URL}/search`, { waitUntil: 'networkidle' });
    await dismissOnboardingIfOpen(page);
    const searchDecoder = page.locator('#ca-error-decoder-input');
    await searchDecoder.waitFor({ state: 'visible' });
    await searchDecoder.fill(
      'fatal: not a git repository (or any of the parent directories): .git'
    );
    const gitMatch = page.locator('a[href="/errors/err-git-not-a-git-repository"]').first();
    await gitMatch.waitFor({ state: 'visible' });
    await gitMatch.click();
    await page.waitForURL('**/errors/err-git-not-a-git-repository');

    // 5. Command Palette (Ctrl+K) with ">" prefix
    await page.keyboard.press('Control+k');
    const cmdkInput = page.locator('[cmdk-input]');
    await cmdkInput.waitFor({ state: 'visible' });
    await cmdkInput.fill('> Error: ImagePullBackOff');
    const cmdkErrorItem = page.locator('[cmdk-item]', { hasText: 'ImagePullBackOff' }).first();
    await cmdkErrorItem.waitFor({ state: 'visible' });
    await cmdkErrorItem.click();
    await page.waitForURL('**/errors/err-k8s-imagepullbackoff');

    // 6. Keyboard-only navigation on Home
    await page.goto(`${BASE_URL}/`, { waitUntil: 'networkidle' });
    await dismissOnboardingIfOpen(page);
    await page.locator('#ca-error-decoder-input').focus();
    await page.keyboard.type('EADDRINUSE: address already in use :::3000');
    const addrMatch = page.locator('a[href="/errors/err-address-already-in-use"]').first();
    await addrMatch.waitFor({ state: 'visible' });
    await addrMatch.focus();
    await page.keyboard.press('Enter');
    await page.waitForURL('**/errors/err-address-already-in-use');

    // 7. Offline check: install ssh error pack in Settings, then go offline, decode, and open
    await page.goto(`${BASE_URL}/settings`, { waitUntil: 'networkidle' });
    const installErrorsBtn = page.getByRole('button', { name: /Install All Error Packs/i });
    await installErrorsBtn.waitFor({ state: 'visible' });
    await installErrorsBtn.click();
    await page
      .getByText(/Installed error/i)
      .first()
      .waitFor({ state: 'visible', timeout: 15000 });

    await page.goto(`${BASE_URL}/`, { waitUntil: 'networkidle' });
    await context.setOffline(true);
    await page.locator('#ca-error-decoder-input').fill('bash: jq: command not found');
    const cmdNotFound = page.locator('a[href="/errors/err-command-not-found"]').first();
    await cmdNotFound.waitFor({ state: 'visible' });

    assert.equal(consoleErrors.length, 0, `Console errors: ${consoleErrors.join('; ')}`);
    assert.equal(pageErrors.length, 0, `Page errors: ${pageErrors.join('; ')}`);

    process.stdout.write('E2E Error Decoder + Axe checks passed.\n');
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
