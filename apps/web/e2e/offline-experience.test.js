import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { createRequire } from 'node:module';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright-core');
const axePath = require.resolve('axe-core/axe.min.js');

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const offlineHtmlPath = path.resolve(__dirname, '../public/offline.html');
const swPath = path.resolve(__dirname, '../public/sw.js');

function startStaticServer() {
  const html = fs.readFileSync(offlineHtmlPath, 'utf8');
  const server = http.createServer((req, res) => {
    if (req.url === '/offline.html') {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(html);
      return;
    }
    res.writeHead(200, { 'Content-Type': 'text/plain' });
    res.end('ok');
  });
  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      resolve({ server, url: `http://127.0.0.1:${port}/offline.html` });
    });
  });
}

test('sw.js precaches /offline.html with versioned cache and safe fallback', () => {
  const sw = fs.readFileSync(swPath, 'utf8');
  assert.match(sw, /const OFFLINE_URL = '\/offline\.html';/);
  assert.match(sw, /const CACHE_NAME = `commandatlas-\$\{CACHE_VERSION\}`;/);
  assert.match(sw, /caches\.delete\(key\)/);
  assert.match(sw, /caches\.match\(event\.request\)/);
  assert.match(sw, /caches\.match\(OFFLINE_URL\)/);
  assert.match(sw, /new Response\('Offline'/);
});

test('public/offline.html is self-contained, styled, responsive, and passes axe', async () => {
  const { server, url } = await startStaticServer();
  const candidates = [
    process.env.CHROME_PATH,
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  ].filter(Boolean);
  const executablePath = candidates.find((p) => fs.existsSync(p));
  const browser = await chromium.launch({
    headless: true,
    ...(executablePath ? { executablePath } : {}),
  });
  const errors = [];
  const externalRequests = [];

  try {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await context.newPage();
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text());
    });
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('request', (req) => {
      const u = new URL(req.url());
      if (u.hostname !== '127.0.0.1' && u.protocol !== 'data:') {
        externalRequests.push(req.url());
      }
    });

    await page.goto(url, { waitUntil: 'domcontentloaded' });

    // Check computed styles (proves page is truly styled, not raw fallback HTML)
    const styles = await page.evaluate(() => {
      const bodyBg = getComputedStyle(document.body).backgroundColor;
      const h1Size = getComputedStyle(document.querySelector('h1')).fontSize;
      const h1Text = document.querySelector('h1').textContent.trim();
      const btnText = document.getElementById('retry-btn')?.textContent.trim();
      const links = Array.from(document.querySelectorAll('.quick-link')).map((a) =>
        a.getAttribute('href')
      );
      return { bodyBg, h1Size, h1Text, btnText, links };
    });

    assert.equal(styles.bodyBg, 'rgb(11, 11, 12)');
    assert.equal(styles.h1Size, '28px');
    assert.equal(styles.h1Text, "You're offline");
    assert.equal(styles.btnText, 'Try again');
    assert.deepEqual(styles.links, ['/', '/search', '/bookmarks', '/notes', '/review']);
    assert.equal(externalRequests.length, 0);

    // Check IndexedDB pack display and last synced timestamp
    await page.evaluate(() => {
      window.localStorage.setItem('commandatlas_last_synced_at', '2026-12-24T12:00:00.000Z');
      return new Promise((resolve, reject) => {
        const req = indexedDB.open('commandatlas_db', 1);
        req.onupgradeneeded = () => {
          req.result.createObjectStore('packs', { keyPath: 'packId' });
        };
        req.onerror = () => reject(req.error);
        req.onsuccess = () => {
          const db = req.result;
          const tx = db.transaction(['packs'], 'readwrite');
          const store = tx.objectStore('packs');
          store.put({ packId: 'git', version: '1', installedAt: '2026-12-24T12:00:00.000Z' });
          store.put({ packId: 'docker', version: '1', installedAt: '2026-12-24T12:00:00.000Z' });
          tx.oncomplete = () => {
            db.close();
            resolve();
          };
        };
      });
    });

    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#packs-section:not(.hidden)');
    const packsText = await page.locator('#packs-section').innerText();
    assert.match(packsText, /Installed packs \(2\)/);
    assert.match(packsText, /git/);
    assert.match(packsText, /docker/);
    const syncedText = await page.locator('#last-synced').innerText();
    assert.match(syncedText, /Last synced/);

    // axe-core accessibility check (0 violations)
    await page.addScriptTag({ path: axePath });
    const axeResults = await page.evaluate(() => window.axe.run(document));
    assert.equal(
      axeResults.violations.length,
      0,
      `axe violations: ${JSON.stringify(axeResults.violations.map((v) => v.id))}`
    );

    // Responsive overflow checks (1440px and 375px)
    const overflowDesktop = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth
    );
    assert.equal(overflowDesktop, false);

    await page.setViewportSize({ width: 375, height: 812 });
    const overflowMobile = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth
    );
    assert.equal(overflowMobile, false);

    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
    server.closeAllConnections?.();
    server.close();
  }
});
