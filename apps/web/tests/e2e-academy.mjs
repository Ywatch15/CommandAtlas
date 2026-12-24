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
const PORT = Number(process.env.E2E_ACADEMY_PORT || 3095);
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

  try {
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await context.newPage();

    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        const text = msg.text();
        if (!text.includes('favicon')) consoleErrors.push(text);
      }
    });
    page.on('pageerror', (err) => pageErrors.push(String(err)));

    // 1. /academy desktop load + courses/sheets/quizzes visible
    await page.goto(`${BASE_URL}/academy`, { waitUntil: 'networkidle' });
    // Dismiss first-visit onboarding dialog if shown on a fresh browser profile
    const dialog = page.locator('[role="dialog"][data-state="open"]');
    if (await dialog.isVisible({ timeout: 1500 }).catch(() => false)) {
      await page.keyboard.press('Escape');
      await dialog.waitFor({ state: 'hidden', timeout: 3000 }).catch(() => {});
    }
    const academyText = await page.textContent('body');
    assert.ok(academyText.includes('Git Fundamentals for Developers'), 'Git course missing');
    assert.ok(academyText.includes('Linux Essentials for Beginners'), 'Linux course missing');
    assert.ok(academyText.includes('Docker basics quiz'), 'Docker quiz missing');
    assert.ok(academyText.includes('Kubernetes essentials quiz'), 'K8s quiz missing');
    assert.ok(academyText.includes('Networking troubleshooting quiz'), 'Networking quiz missing');
    assert.ok(academyText.includes('SSH essentials quiz'), 'SSH quiz missing');
    await runAxe(page, '/academy desktop');

    // 2. Course page loads
    await page.goto(`${BASE_URL}/academy/courses/linux-essentials-for-beginners`, {
      waitUntil: 'networkidle',
    });
    const courseText = await page.textContent('body');
    assert.ok(courseText.includes('Orientation and Getting Help'), 'Lesson 1 link missing');
    await runAxe(page, '/academy/courses/linux-essentials-for-beginners');

    // 3. Quiz runner renders question & shows instant explanation
    await page.goto(`${BASE_URL}/academy/quizzes/docker/docker-basics`, {
      waitUntil: 'networkidle',
    });
    const quizDialog = page.locator('[role="dialog"][data-state="open"]');
    if (await quizDialog.isVisible({ timeout: 1000 }).catch(() => false)) {
      await page.keyboard.press('Escape');
      await quizDialog.waitFor({ state: 'hidden', timeout: 3000 }).catch(() => {});
    }
    const quizText = await page.textContent('body');
    assert.ok(quizText.includes('Docker basics quiz'), 'Quiz title missing');
    const optBtn = page.locator('button', { hasText: /^docker ps$/ }).first();
    await optBtn.click();
    const checkBtn = page.getByRole('button', { name: /check/i });
    if (await checkBtn.isVisible().catch(() => false)) {
      await checkBtn.click();
      await page.waitForTimeout(150);
      const afterText = await page.textContent('body');
      assert.ok(afterText.includes('Correct.'), 'Instant explanation did not appear');
    }
    await runAxe(page, '/academy/quizzes/docker/docker-basics');

    // 4. Mobile 375px viewport: no horizontal scroll + mobile nav has new entries
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto(`${BASE_URL}/academy`, { waitUntil: 'networkidle' });
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth
    );
    assert.ok(overflow <= 1, `Horizontal overflow on 375px /academy: ${overflow}px`);

    // Open mobile menu drawer if toggle exists
    const menuBtn = page.getByRole('button', { name: /menu|navigation/i }).first();
    if (await menuBtn.isVisible().catch(() => false)) {
      await menuBtn.click();
      await page.waitForTimeout(250);
      const navText = await page.textContent('body');
      assert.ok(navText.includes('Academy'), 'Mobile nav missing Academy');
      assert.ok(navText.includes('Roadmaps'), 'Mobile nav missing Roadmaps');
      assert.ok(navText.includes('SVG Sandboxes'), 'Mobile nav missing SVG Sandboxes');
      assert.ok(navText.includes('Workflows'), 'Mobile nav missing Workflows');
      assert.ok(navText.includes('The Visuals'), 'Mobile nav missing The Visuals');
    }

    assert.equal(pageErrors.length, 0, `Page errors:\n${pageErrors.join('\n')}`);
    assert.equal(consoleErrors.length, 0, `Console errors:\n${consoleErrors.join('\n')}`);

    console.log('E2E Academy PASS (desktop, course, quiz, 375px mobile, mobile nav, axe)');
  } finally {
    await browser.close();
    if (server) server.kill();
  }
}

main().catch((err) => {
  console.error('E2E Academy FAIL:', err);
  process.exit(1);
});
