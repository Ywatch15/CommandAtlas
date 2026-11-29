import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { getRadialItemOffset, isRouteActive } from '../components/ui/navigationLayout.js';
import {
  EXPLORE_CORE_TOOLS,
  EXPLORE_TOP_TECH,
  MOBILE_DOCK_ITEMS,
  MOBILE_WHEEL_ITEMS,
  WORKSPACE_LINKS,
} from '../components/navigation/navigationConfig.js';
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

describe('Navigation primitives & layout helpers', () => {
  it('merges Tailwind utility classes cleanly via cn()', () => {
    const isHidden = false;
    assert.equal(cn('px-2 py-1', 'px-4', isHidden && 'hidden'), 'py-1 px-4');
  });

  it('positions 7 mobile radial wheel nodes starting at -90deg (12 o-clock) with responsive offset', () => {
    assert.equal(MOBILE_WHEEL_ITEMS.length, 7);

    const first = getRadialItemOffset(0, MOBILE_WHEEL_ITEMS.length);
    assert.equal(first.angleDeg, -90);
    assert.equal(first.ux, 0);
    assert.equal(first.uy, -1);
    assert.match(first.transform, /min\(122px,\s*33vw\)/);

    const angles = MOBILE_WHEEL_ITEMS.map(
      (_, idx) => getRadialItemOffset(idx, MOBILE_WHEEL_ITEMS.length).angleDeg
    );
    for (let i = 1; i < angles.length; i += 1) {
      assert.ok(Math.abs(angles[i] - angles[i - 1] - 360 / 7) < 1e-9);
    }
  });

  it('matches active routes for radial nodes and mega-menu links', () => {
    const categoriesItem = EXPLORE_CORE_TOOLS.find((t) => t.href === '/categories');
    assert.equal(isRouteActive('/categories', categoriesItem), true);
    assert.equal(isRouteActive('/category/linux', categoriesItem), true);
    assert.equal(isRouteActive('/compare', categoriesItem), false);

    const practiceItem = MOBILE_WHEEL_ITEMS.find((t) => t.href === '/practice/all');
    assert.equal(isRouteActive('/practice/all', practiceItem), true);
    assert.equal(isRouteActive('/practice/git', practiceItem), true);

    assert.equal(EXPLORE_TOP_TECH.length, 4);
    assert.equal(WORKSPACE_LINKS.length, 4);
    assert.deepEqual(
      MOBILE_DOCK_ITEMS.map((i) => i.href),
      ['/notes', '/profile', '/settings']
    );
  });

  it('keeps all @radix-ui, lucide-react, and react-icons imports inside components/ui/', () => {
    const appFiles = [
      ...walkFiles(path.join(WEB_DIR, 'app')),
      ...walkFiles(path.join(WEB_DIR, 'components')),
    ];
    const uiDirPrefix = path.join(WEB_DIR, 'components', 'ui') + path.sep;
    const violations = [];

    for (const file of appFiles) {
      if (file.startsWith(uiDirPrefix)) continue;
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
