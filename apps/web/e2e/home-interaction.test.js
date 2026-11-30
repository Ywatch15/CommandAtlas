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

async function dismissOnboardingIfOpen(page) {
  const skipBtn = page.locator('button:has-text("Skip setup")');
  try {
    await skipBtn.waitFor({ state: 'visible', timeout: 2500 });
    await skipBtn.click();
    await page.locator('.ca-dialog-overlay').waitFor({ state: 'hidden', timeout: 3000 });
  } catch {
    // Onboarding already completed/suppressed in this context
  }
}

describe('Desktop Mega-Menu & Home Interaction Regression', () => {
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

  it('at 1280px: hover Browse, topic navigation, Learn/Tools panels, keyboard nav, active states, Search, Install App, offline gating, 0 console errors', async () => {
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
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
    await dismissOnboardingIfOpen(page);

    // How-to top-level link omitted because /how index route does not exist
    assert.equal(await page.locator('nav[aria-label="Global header"] a[href="/how"]').count(), 0);

    // 1. Hover Browse opens featured tile + 21 offline topics
    const browseBtn = page.locator(
      'nav[aria-label="Primary navigation"] button:has-text("Browse")'
    );
    await browseBtn.hover();
    await page.locator('text=21 topics, 366 commands, works offline').waitFor({
      state: 'visible',
      timeout: 5000,
    });
    await page.locator('a[href="/categories"]:has-text("Open all topics")').waitFor({
      state: 'visible',
      timeout: 5000,
    });

    const browseMetrics = await page.evaluate(() => {
      const vp = document.querySelector('.ca-navmenu-viewport');
      const topicLinks = document.querySelectorAll('.ca-navmenu-viewport a[href^="/category/"]');
      const rect = vp ? vp.getBoundingClientRect() : null;
      return {
        topicCount: topicLinks.length,
        width: rect ? rect.width : 0,
      };
    });
    assert.equal(browseMetrics.topicCount, 21, 'Browse panel should list all 21 generated topics');
    assert.ok(browseMetrics.width <= 725, `Browse width ${browseMetrics.width} should be <= 720px`);

    // Click a topic in Browse -> navigates to /category/linux and closes panel
    await page.locator('.ca-navmenu-viewport a[href="/category/linux"]').click();
    await page.waitForURL('**/category/linux', { timeout: 10000 });
    assert.match(page.url(), /\/category\/linux$/);
    await page.waitForTimeout(250);
    assert.equal(
      await browseBtn.getAttribute('data-active'),
      'true',
      'Browse trigger should highlight on /category/linux'
    );

    // 2. Open Learn & Tools panels + verify width 320-420px + Tools -> Compare & Search
    const learnBtn = page.locator('nav[aria-label="Primary navigation"] button:has-text("Learn")');
    await learnBtn.hover();
    await page.locator('.ca-navmenu-viewport a[href="/learning"]').waitFor({
      state: 'visible',
      timeout: 5000,
    });
    const learnWidth = await page.evaluate(
      () => document.querySelector('.ca-navmenu-viewport')?.getBoundingClientRect().width || 0
    );
    assert.ok(
      learnWidth >= 320 && learnWidth <= 420,
      `Learn panel width ${learnWidth} should be in 320-420px`
    );

    const toolsBtn = page.locator('nav[aria-label="Primary navigation"] button:has-text("Tools")');
    await toolsBtn.hover();
    await page.locator('.ca-navmenu-viewport a[href="/compare"]').waitFor({
      state: 'visible',
      timeout: 5000,
    });
    const toolsWidth = await page.evaluate(
      () => document.querySelector('.ca-navmenu-viewport')?.getBoundingClientRect().width || 0
    );
    assert.ok(
      toolsWidth >= 320 && toolsWidth <= 420,
      `Tools panel width ${toolsWidth} should be in 320-420px`
    );

    await page.locator('.ca-navmenu-viewport a[href="/compare"]').click();
    await page.waitForURL('**/compare', { timeout: 10000 });
    assert.match(page.url(), /\/compare$/);
    assert.equal(await toolsBtn.getAttribute('data-active'), 'true');

    // Active highlight on /learning and /command/grep
    await page.goto(`${baseUrl}/learning`, { waitUntil: 'load', timeout: 30000 });
    assert.equal(await learnBtn.getAttribute('data-active'), 'true');
    await page.goto(`${baseUrl}/command/grep`, { waitUntil: 'load', timeout: 30000 });
    assert.equal(await browseBtn.getAttribute('data-active'), 'true');

    // 3. Keyboard navigation: focus Browse -> ArrowRight -> ArrowDown opens Learn -> Tab -> Esc restores focus
    await page.goto(`${baseUrl}/`, { waitUntil: 'networkidle', timeout: 30000 });
    await browseBtn.focus();
    await page.keyboard.press('ArrowRight');
    await page.waitForFunction(() => document.activeElement?.textContent?.includes('Learn'), null, {
      timeout: 3000,
    });

    await page.keyboard.press('ArrowDown');
    await page.locator('.ca-navmenu-viewport a[href="/learning"]').waitFor({
      state: 'visible',
      timeout: 5000,
    });
    await page.keyboard.press('Tab');
    await page.waitForFunction(
      () => Boolean(document.activeElement?.closest('.ca-navmenu-viewport')),
      null,
      { timeout: 3000 }
    );

    await page.keyboard.press('Escape');
    await page.waitForTimeout(250);
    const closedCheck = await page.evaluate(() => ({
      openState: document.querySelector(
        'nav[aria-label="Primary navigation"] button[aria-expanded="true"]'
      ),
      activeText: document.activeElement?.textContent || '',
    }));
    assert.equal(closedCheck.openState, null, 'Escape should close open mega-menu panel');
    assert.match(closedCheck.activeText, /Learn/, 'Escape should return focus to Learn trigger');

    // 4. AccountMenu avatar trigger opens Profile, Settings, Sign in and closes on Escape
    const accountBtn = page.locator('button[aria-label="Account and settings"]');
    await accountBtn.click();
    await page.locator('[role="menu"][aria-label="Account menu"]').waitFor({
      state: 'visible',
      timeout: 5000,
    });
    await page.locator('[role="menu"] a[href="/profile"]').waitFor({ state: 'visible' });
    await page.locator('[role="menu"] a[href="/settings"]').waitFor({ state: 'visible' });
    await page.locator('[role="menu"] a[href="/login"]').waitFor({ state: 'visible' });
    await page.keyboard.press('Escape');
    await page.locator('[role="menu"][aria-label="Account menu"]').waitFor({
      state: 'hidden',
      timeout: 5000,
    });

    // 5. Cmd/Ctrl+K Command Palette & Tools -> Search item both open palette
    await page.keyboard.press('Control+k');
    const paletteDialog = page.locator('[role="dialog"]');
    await paletteDialog.waitFor({ state: 'visible', timeout: 5000 });
    await page.keyboard.press('Escape');
    await paletteDialog.waitFor({ state: 'hidden', timeout: 5000 });

    await toolsBtn.click();
    await page
      .locator('.ca-navmenu-viewport button:has-text("Search")')
      .waitFor({ state: 'visible', timeout: 5000 });
    await page.locator('.ca-navmenu-viewport button:has-text("Search")').click();
    await paletteDialog.waitFor({ state: 'visible', timeout: 5000 });
    await page.keyboard.press('Escape');
    await paletteDialog.waitFor({ state: 'hidden', timeout: 5000 });

    // 6. Install App button & Install Linux Offline Pack + offline /categories gating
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

    await browseBtn.click();
    await page.locator('.ca-navmenu-viewport a[href="/categories"]').click();
    await page.waitForURL('**/categories', { timeout: 10000 });
    await page.waitForTimeout(300);
    const onlineText = await page.locator('header').innerText();
    assert.match(onlineText, /21\s*\/\s*21\s*topics/);

    await page.evaluate(() => {
      Object.defineProperty(window.navigator, 'onLine', { configurable: true, value: false });
      window.dispatchEvent(new Event('offline'));
    });
    await page.waitForTimeout(300);
    const offlineText = await page.locator('header').innerText();
    assert.match(offlineText, /1\s*\/\s*1\s*topics/);

    await page.evaluate(() => {
      Object.defineProperty(window.navigator, 'onLine', { configurable: true, value: true });
      window.dispatchEvent(new Event('online'));
    });
    await page.waitForTimeout(300);
    const restoredText = await page.locator('header').innerText();
    assert.match(restoredText, /21\s*\/\s*21\s*topics/);

    assert.deepEqual(consoleErrors, [], `Unexpected console errors: ${consoleErrors.join('\n')}`);
    assert.deepEqual(pageErrors, [], `Unexpected page errors: ${pageErrors.join('\n')}`);

    await context.close();
  });

  it('at 1024px: zero horizontal overflow and Browse/Learn/Tools panels stay inside viewport bounds', async () => {
    const context = await browser.newContext({ viewport: { width: 1024, height: 768 } });
    const page = await context.newPage();

    const consoleErrors = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });

    await page.goto(`${baseUrl}/`, { waitUntil: 'load', timeout: 30000 });
    await dismissOnboardingIfOpen(page);

    for (const label of ['Browse', 'Learn', 'Tools']) {
      await page
        .locator(`nav[aria-label="Primary navigation"] button:has-text("${label}")`)
        .click();
      await page.waitForTimeout(250);
      const bounds = await page.evaluate(() => {
        const vp = document.querySelector('.ca-navmenu-viewport');
        const r = vp ? vp.getBoundingClientRect() : null;
        return {
          scrollWidth: document.documentElement.scrollWidth,
          innerWidth: window.innerWidth,
          left: r ? r.left : -1,
          right: r ? r.right : 9999,
        };
      });
      assert.ok(
        bounds.scrollWidth <= bounds.innerWidth,
        `1024px overflow on ${label}: ${bounds.scrollWidth} > ${bounds.innerWidth}`
      );
      assert.ok(bounds.left >= 0 && bounds.right <= bounds.innerWidth, `${label} panel clipped`);
    }

    assert.deepEqual(consoleErrors, []);
    await context.close();
  });

  it('at 768px and 375px: mobile hamburger drawer works with zero Documentation Tree sidebar and zero overflow', async () => {
    for (const width of [768, 375]) {
      const context = await browser.newContext({ viewport: { width, height: 812 } });
      const page = await context.newPage();
      const consoleErrors = [];
      page.on('console', (msg) => {
        if (msg.type() === 'error') consoleErrors.push(msg.text());
      });

      await page.goto(`${baseUrl}/command/grep`, { waitUntil: 'load', timeout: 30000 });
      await dismissOnboardingIfOpen(page);

      const browseVisible = await page
        .locator('nav[aria-label="Primary navigation"] button:has-text("Browse")')
        .isVisible()
        .catch(() => false);
      assert.equal(browseVisible, false, `Desktop mega-menu should be hidden at ${width}px`);

      const hamburger = page.locator('button[aria-label="Toggle navigation menu"]');
      assert.equal(await hamburger.isVisible(), true, `Hamburger should be visible at ${width}px`);
      await hamburger.click();
      await page.locator('[role="dialog"][aria-label="Mobile Navigation"]').waitFor({
        state: 'visible',
        timeout: 5000,
      });
      await hamburger.click();

      assert.equal(
        await page.locator('button[aria-label="Open documentation tree"]').count(),
        0,
        'Documentation tree bottom-sheet trigger should not exist'
      );
      assert.equal(
        await page.locator('aside[aria-label="Documentation sidebar"]').count(),
        0,
        'Documentation sidebar should not exist'
      );

      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth
      );
      assert.equal(overflow, false, `No horizontal overflow expected at ${width}px`);
      assert.deepEqual(consoleErrors, []);

      await context.close();
    }
  });
});
