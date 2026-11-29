import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const WEB_DIR = path.resolve(__dirname, '..');

function findBrowserExecutable() {
  if (process.env.PLAYWRIGHT_CHROMIUM_PATH && fs.existsSync(process.env.PLAYWRIGHT_CHROMIUM_PATH)) {
    return process.env.PLAYWRIGHT_CHROMIUM_PATH;
  }
  const candidates = [
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  ];
  return candidates.find((p) => fs.existsSync(p)) || null;
}

async function waitForServer(url, timeoutMs = 20000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      // retry until ready
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`Timed out waiting for Next.js server at ${url}`);
}

describe('Home Page (/) Headless Interaction Regression', () => {
  let serverProc = null;
  let browser = null;
  let baseUrl = process.env.E2E_BASE_URL || '';

  before(async () => {
    const executablePath = findBrowserExecutable();
    assert.ok(executablePath, 'No Chromium/Chrome/Edge executable found for headless E2E test');

    if (!baseUrl) {
      const port = 4409;
      baseUrl = `http://127.0.0.1:${port}`;
      const nextBin = path.resolve(WEB_DIR, '../../node_modules/next/dist/bin/next');
      serverProc = spawn(process.execPath, [nextBin, 'start', '-p', String(port)], {
        cwd: WEB_DIR,
        stdio: 'ignore',
      });
      await waitForServer(baseUrl);
    }

    browser = await chromium.launch({
      executablePath,
      headless: true,
      args: ['--no-sandbox', '--disable-gpu'],
    });
  });

  after(async () => {
    if (browser) await browser.close();
    if (serverProc && !serverProc.killed) serverProc.kill();
  });

  it('navigates Categories & Compare, opens Cmd/Ctrl+K palette, triggers Install App, with 0 console errors', async () => {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await context.newPage();

    const consoleErrors = [];
    const pageErrors = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    page.on('pageerror', (err) => {
      pageErrors.push(String(err));
    });

    await page.goto(`${baseUrl}/`, { waitUntil: 'load', timeout: 30000 });
    // Allow OnboardingDialog 500ms timer to run, then skip setup if shown
    await page.waitForTimeout(700);
    const skipBtn = page.locator('button:has-text("Skip setup")');
    if (await skipBtn.isVisible().catch(() => false)) {
      await skipBtn.click();
      await page.waitForTimeout(200);
    }

    // Open desktop Explore mega-menu and verify Categories & Compare links are interactive
    const exploreTrigger = page.locator('button:has-text("Explore")').first();
    await exploreTrigger.click();
    await page
      .locator('a[href="/categories"]')
      .first()
      .waitFor({ state: 'visible', timeout: 5000 });

    const hitCheck = await page.evaluate(() => {
      const cat = document.querySelector('a[href="/categories"]');
      const cmp = document.querySelector('a[href="/compare"]');
      if (!cat || !cmp) return { ok: false };
      const cr = cat.getBoundingClientRect();
      const mr = cmp.getBoundingClientRect();
      const topCat = document.elementFromPoint(cr.left + cr.width / 2, cr.top + cr.height / 2);
      const topCmp = document.elementFromPoint(mr.left + mr.width / 2, mr.top + mr.height / 2);
      return {
        ok: (topCat === cat || cat.contains(topCat)) && (topCmp === cmp || cmp.contains(topCmp)),
      };
    });
    assert.equal(hitCheck.ok, true, 'Categories/Compare nav links must not be occluded');

    // 1. Categories navigation
    await page.locator('a[href="/categories"]').first().click();
    await page.waitForURL('**/categories', { timeout: 10000 });
    assert.match(page.url(), /\/categories$/);

    // 2. Compare navigation from /
    await page.goto(`${baseUrl}/`, { waitUntil: 'load', timeout: 30000 });
    await page.locator('button:has-text("Explore")').first().click();
    await page.locator('a[href="/compare"]').first().waitFor({ state: 'visible', timeout: 5000 });
    await page.locator('a[href="/compare"]').first().click();
    await page.waitForURL('**/compare', { timeout: 10000 });
    assert.match(page.url(), /\/compare$/);

    // 3. Cmd/Ctrl+K Command Palette opens and closes cleanly
    await page.goto(`${baseUrl}/`, { waitUntil: 'load', timeout: 30000 });
    await page.keyboard.press('Control+k');
    const paletteDialog = page.locator('[role="dialog"]');
    await paletteDialog.waitFor({ state: 'visible', timeout: 5000 });
    assert.equal(await paletteDialog.isVisible(), true);
    await page.keyboard.press('Escape');
    await paletteDialog.waitFor({ state: 'hidden', timeout: 5000 });

    // 4. Install App button (beforeinstallprompt) & Install Linux Offline Pack button work
    await page.evaluate(() => {
      window.__installPromptCalled = false;
      const evt = new CustomEvent('beforeinstallprompt', { cancelable: true });
      evt.prompt = () => {
        window.__installPromptCalled = true;
      };
      evt.userChoice = Promise.resolve({ outcome: 'dismissed' });
      window.dispatchEvent(evt);
    });
    const installAppBtn = page.locator('button[aria-label="Install CommandAtlas"]');
    await installAppBtn.waitFor({ state: 'visible', timeout: 5000 });
    await installAppBtn.click();
    const promptCalled = await page.evaluate(() => window.__installPromptCalled);
    assert.equal(promptCalled, true, 'Install App button should invoke deferredPrompt.prompt()');

    await page.locator('button:has-text("Install Linux Offline Pack")').click();
    await page
      .locator('text=Linux Pack installed to IndexedDB for offline access.')
      .waitFor({ state: 'visible', timeout: 10000 });

    // 5. With only Linux pack installed: online /categories still shows all topics;
    //    offline shows ONLY downloaded Linux batch; returning online restores all topics.
    await page.locator('button:has-text("Explore")').first().click();
    await page
      .locator('a[href="/categories"]')
      .first()
      .waitFor({ state: 'visible', timeout: 5000 });
    await page.locator('a[href="/categories"]').first().click();
    await page.waitForURL('**/categories', { timeout: 10000 });
    await page.waitForTimeout(300);
    const onlineText = await page.locator('header').innerText();
    assert.match(
      onlineText,
      /21\s*\/\s*21\s*topics/,
      `Expected all 21 topics online, got: ${onlineText}`
    );

    await page.evaluate(() => {
      Object.defineProperty(window.navigator, 'onLine', { configurable: true, value: false });
      window.dispatchEvent(new Event('offline'));
    });
    await page.waitForTimeout(300);
    const offlineText = await page.locator('header').innerText();
    assert.match(
      offlineText,
      /1\s*\/\s*1\s*topics/,
      `Expected 1/1 downloaded topic offline, got: ${offlineText}`
    );

    await page.evaluate(() => {
      Object.defineProperty(window.navigator, 'onLine', { configurable: true, value: true });
      window.dispatchEvent(new Event('online'));
    });
    await page.waitForTimeout(300);
    const restoredText = await page.locator('header').innerText();
    assert.match(
      restoredText,
      /21\s*\/\s*21\s*topics/,
      `Expected all 21 topics back online, got: ${restoredText}`
    );

    assert.deepEqual(consoleErrors, [], `Unexpected console errors: ${consoleErrors.join('\n')}`);
    assert.deepEqual(pageErrors, [], `Unexpected page errors: ${pageErrors.join('\n')}`);

    await context.close();
  });
});
