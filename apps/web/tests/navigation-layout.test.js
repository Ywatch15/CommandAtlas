import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  ACCOUNT_PREFIXES,
  BROWSE_LINK,
  HOW_TO_ROUTE_EXISTS,
  LEARN_LINKS,
  MOBILE_DRAWER_LINKS,
  TOOLS_LINKS,
  isAnyRouteActive,
  isRouteActive,
} from '../components/layout/navConfig.js';
import { loadNavCatalog } from '../lib/navCatalog.js';
import { cn } from '../lib/utils.js';

const WEB_DIR = path.resolve(import.meta.dirname, '..');

function walkFiles(dir, files = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === 'node_modules' || entry.name.startsWith('.next')) continue;
      walkFiles(fullPath, files);
    } else if (/\.(js|jsx)$/.test(entry.name)) {
      files.push(fullPath);
    }
  }
  return files;
}

describe('Desktop Mega-Menu & Navigation Primitives', () => {
  it('merges Tailwind utility classes cleanly via cn()', () => {
    const isHidden = false;
    assert.equal(cn('px-2 py-1', 'px-4', isHidden && 'hidden'), 'py-1 px-4');
  });

  it('defines Browse, Learn, Tools, and mobile drawer items with accurate active-route matching', () => {
    assert.equal(isRouteActive('/categories', BROWSE_LINK), true);
    assert.equal(isRouteActive('/category/linux', BROWSE_LINK), true);
    assert.equal(isRouteActive('/command/grep', BROWSE_LINK), true);
    assert.equal(isRouteActive('/compare', BROWSE_LINK), false);

    assert.deepEqual(
      LEARN_LINKS.map((i) => i.label),
      [
        'Academy',
        'System Design',
        'Learning paths',
        'Roadmaps',
        'Workflows',
        'The Visuals',
        'Interview prep',
        'Practice lab',
        'Review deck',
        'Mastery atlas',
      ]
    );
    assert.equal(isAnyRouteActive('/academy', LEARN_LINKS), true);
    assert.equal(isAnyRouteActive('/system-design', LEARN_LINKS), true);
    assert.equal(isAnyRouteActive('/roadmaps', LEARN_LINKS), true);
    assert.equal(isAnyRouteActive('/review', LEARN_LINKS), true);
    assert.equal(isAnyRouteActive('/atlas', LEARN_LINKS), true);
    assert.equal(isAnyRouteActive('/learning', LEARN_LINKS), true);
    assert.equal(isAnyRouteActive('/learn/git-mastery', LEARN_LINKS), true);
    assert.equal(isAnyRouteActive('/workflows', LEARN_LINKS), true);
    assert.equal(isAnyRouteActive('/visualizers', LEARN_LINKS), true);
    assert.equal(isAnyRouteActive('/interview-prep/linux', LEARN_LINKS), true);
    assert.equal(isAnyRouteActive('/practice/bash', LEARN_LINKS), true);

    assert.deepEqual(
      TOOLS_LINKS.map((i) => i.label),
      [
        'Compare',
        'Explain',
        'Incident War-Room',
        'Search',
        'Error decoder',
        'Command builder',
        'Bookmarks',
        'Notes',
      ]
    );
    assert.equal(isAnyRouteActive('/explain', TOOLS_LINKS), true);
    assert.equal(isAnyRouteActive('/war-room', TOOLS_LINKS), true);
    assert.equal(isAnyRouteActive('/compare', TOOLS_LINKS), true);
    assert.equal(isAnyRouteActive('/build', TOOLS_LINKS), true);
    assert.equal(isAnyRouteActive('/build/grep', TOOLS_LINKS), true);
    assert.equal(isAnyRouteActive('/errors', TOOLS_LINKS), true);
    assert.equal(
      isAnyRouteActive('/errors/err-ssh-permission-denied-publickey', TOOLS_LINKS),
      true
    );
    assert.equal(isAnyRouteActive('/bookmarks', TOOLS_LINKS), true);
    assert.equal(isAnyRouteActive('/notes', TOOLS_LINKS), true);

    assert.ok(ACCOUNT_PREFIXES.includes('/profile'));
    assert.ok(ACCOUNT_PREFIXES.includes('/settings'));
    assert.equal(MOBILE_DRAWER_LINKS.length, 18);
    assert.ok(MOBILE_DRAWER_LINKS.some((l) => l.href === '/academy'));
    assert.ok(MOBILE_DRAWER_LINKS.some((l) => l.href === '/roadmaps'));
    assert.ok(!MOBILE_DRAWER_LINKS.some((l) => l.href === '/sandboxes/pipe-workbench'));
    assert.ok(MOBILE_DRAWER_LINKS.some((l) => l.href === '/workflows'));
    assert.ok(MOBILE_DRAWER_LINKS.some((l) => l.href === '/visualizers'));
    assert.ok(MOBILE_DRAWER_LINKS.some((l) => l.href === '/errors'));
    assert.ok(MOBILE_DRAWER_LINKS.some((l) => l.href === '/build'));
    assert.ok(MOBILE_DRAWER_LINKS.some((l) => l.href === '/review'));
    assert.ok(MOBILE_DRAWER_LINKS.some((l) => l.href === '/atlas'));
  });

  it('omits How-to when no /how index route exists', () => {
    const hasHowPage = fs.existsSync(path.join(WEB_DIR, 'app', '(app)', 'how', 'page.jsx'));
    assert.equal(HOW_TO_ROUTE_EXISTS, hasHowPage);
    assert.equal(HOW_TO_ROUTE_EXISTS, false);
  });

  it('loads all 21 generated category topics offline via loadNavCatalog()', async () => {
    const catalog = await loadNavCatalog();
    assert.ok(catalog.totalTopics >= 21, `Expected >= 21 topics, got ${catalog.totalTopics}`);
    assert.equal(catalog.categories.length, catalog.totalTopics);
    for (const cat of catalog.categories) {
      assert.ok(cat.slug);
      assert.ok(cat.name);
      assert.equal(typeof cat.commandCount, 'number');
    }
  });

  it('keeps all @radix-ui, lucide-react, and react-icons imports inside components/ui/', () => {
    const appFiles = [
      ...walkFiles(path.join(WEB_DIR, 'app')),
      ...walkFiles(path.join(WEB_DIR, 'components')),
    ];
    const uiDirPrefix = path.join(WEB_DIR, 'components', 'ui') + path.sep;
    const visualsDirPrefix = path.join(WEB_DIR, 'components', 'visuals') + path.sep;
    const violations = [];

    for (const file of appFiles) {
      if (file.startsWith(uiDirPrefix) || file.startsWith(visualsDirPrefix)) continue;
      const src = fs.readFileSync(file, 'utf8');
      if (/from\s+['"](?:@radix-ui\/|lucide-react|react-icons)/.test(src)) {
        violations.push(path.relative(WEB_DIR, file));
      }
    }

    assert.deepEqual(violations, []);
  });

  it('contains zero TypeScript files anywhere under apps/web', () => {
    const tsFiles = [];
    (function scan(dir) {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const fullPath = path.join(dir, entry.name);
        if (entry.isDirectory()) {
          if (entry.name === 'node_modules' || entry.name.startsWith('.next')) continue;
          scan(fullPath);
        } else if (/\.(ts|tsx)$/.test(entry.name)) {
          tsFiles.push(path.relative(WEB_DIR, fullPath));
        }
      }
    })(WEB_DIR);
    assert.deepEqual(tsFiles, []);
  });
});
