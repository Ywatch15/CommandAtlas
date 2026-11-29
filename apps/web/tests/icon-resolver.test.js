import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  CATEGORY_ICON_KEYS,
  resolveCategoryIconKey,
  resolveCommandIconKey,
} from '../components/ui/iconResolver.js';

const CATEGORY_TREE_PATH = path.resolve(
  import.meta.dirname,
  '../public/packs/categories/category-tree.json'
);
const CONTENT_CATEGORIES_DIR = path.resolve(import.meta.dirname, '../../../content/categories');

function getCanonicalRootCategorySlugs() {
  const fromContent = fs
    .readdirSync(CONTENT_CATEGORIES_DIR)
    .filter((f) => f.endsWith('.md'))
    .map((f) => f.replace(/\.md$/, ''))
    .sort();

  if (fs.existsSync(CATEGORY_TREE_PATH)) {
    const tree = JSON.parse(fs.readFileSync(CATEGORY_TREE_PATH, 'utf8'));
    const roots = Array.isArray(tree.roots) ? tree.roots.map((cat) => cat.slug) : [];
    assert.deepEqual(
      [...roots].sort(),
      fromContent,
      'category-tree.json roots should match content'
    );
  }

  return fromContent;
}

describe('CategoryIcon & CommandIcon resolver', () => {
  it('maps every canonical root category slug to an explicit icon key', () => {
    const slugs = getCanonicalRootCategorySlugs();
    assert.ok(slugs.length >= 21, 'Expected at least 21 root categories');

    for (const slug of slugs) {
      assert.ok(
        Object.hasOwn(CATEGORY_ICON_KEYS, slug),
        `Missing CATEGORY_ICON_KEYS entry for "${slug}"`
      );
      assert.equal(resolveCategoryIconKey(slug), CATEGORY_ICON_KEYS[slug]);
    }
  });

  it('resolves flagship brand category logos vs technical icons and falls back cleanly', () => {
    assert.equal(resolveCategoryIconKey('bash'), 'brand:bash');
    assert.equal(resolveCategoryIconKey('docker'), 'brand:docker');
    assert.equal(resolveCategoryIconKey('git'), 'brand:git');
    assert.equal(resolveCategoryIconKey('kubernetes'), 'brand:kubernetes');
    assert.equal(resolveCategoryIconKey('linux'), 'brand:linux');
    assert.equal(resolveCategoryIconKey('powershell'), 'brand:powershell');
    assert.equal(resolveCategoryIconKey('networking'), 'lucide:Network');
    assert.equal(resolveCategoryIconKey('cloud-cli/aws'), 'lucide:Cloud');
    assert.equal(resolveCategoryIconKey('unknown-topic'), 'lucide:Terminal');
    assert.equal(resolveCategoryIconKey(''), 'lucide:Terminal');
  });

  it('resolves exact and prefix-matched command brand icons', () => {
    const cases = [
      ['terraform', 'devops-utilities', 'brand:terraform'],
      ['terraform-plan', 'devops-utilities', 'brand:terraform'],
      ['ansible-playbook', 'devops-utilities', 'brand:ansible'],
      ['helm-install', 'kubernetes', 'brand:helm'],
      ['packer', 'devops-utilities', 'brand:packer'],
      ['vagrant', 'devops-utilities', 'brand:vagrant'],
      ['aws-s3', 'cloud-cli', 'brand:aws'],
      ['az-vm', 'cloud-cli', 'brand:azure'],
      ['gcloud-compute', 'cloud-cli', 'brand:gcp'],
      ['gsutil', 'cloud-cli', 'brand:gcp'],
      ['docker-compose', 'docker', 'brand:docker'],
      ['kubectl-apply', 'kubernetes', 'brand:kubernetes'],
      ['k9s', 'kubernetes', 'brand:kubernetes'],
      ['git-rebase', 'git', 'brand:git'],
      ['nginx', 'networking', 'brand:nginx'],
      ['psql', 'devops-utilities', 'brand:postgresql'],
      ['postgres-dump', 'devops-utilities', 'brand:postgresql'],
      ['mysql', 'devops-utilities', 'brand:mysql'],
      ['redis-cli', 'devops-utilities', 'brand:redis'],
      ['npm-install', 'package-managers', 'brand:npm'],
      ['npx', 'package-managers', 'brand:npm'],
      ['node', 'shell-scripting', 'brand:nodejs'],
      ['python3', 'shell-scripting', 'brand:python'],
      ['pip3', 'package-managers', 'brand:python'],
      ['curl', 'networking', 'brand:curl'],
      ['apt-get', 'package-managers', 'brand:debian'],
      ['dpkg', 'package-managers', 'brand:debian'],
      ['brew', 'package-managers', 'brand:homebrew'],
      ['dnf', 'package-managers', 'brand:redhat'],
      ['rpm', 'package-managers', 'brand:redhat'],
      ['yum', 'package-managers', 'brand:redhat'],
      ['vim', 'text-processing', 'brand:vim'],
      ['nvim', 'text-processing', 'brand:neovim'],
      ['tmux', 'unix', 'brand:tmux'],
      ['systemctl', 'linux', 'brand:linux'],
      ['journalctl', 'linux', 'brand:linux'],
      ['openssl', 'permissions', 'brand:openssl'],
      ['jq', 'text-processing', 'brand:json'],
      ['yq', 'text-processing', 'brand:yaml'],
    ];

    for (const [slug, category, expectedKey] of cases) {
      const resolved = resolveCommandIconKey(slug, category);
      assert.deepEqual(
        resolved,
        { key: expectedKey, matchedBy: 'command' },
        `Expected ${slug} -> ${expectedKey}`
      );
    }
  });

  it('falls back to CategoryIcon key for non-branded commands and avoids false prefix matches', () => {
    assert.deepEqual(resolveCommandIconKey('grep', 'text-processing'), {
      key: 'lucide:FileText',
      matchedBy: 'category',
    });
    assert.deepEqual(resolveCommandIconKey('awk', 'Text Processing'), {
      key: 'lucide:FileText',
      matchedBy: 'category',
    });
    assert.deepEqual(resolveCommandIconKey('chmod', 'permissions'), {
      key: 'lucide:ShieldCheck',
      matchedBy: 'category',
    });
    assert.deepEqual(resolveCommandIconKey('pipewire', 'linux'), {
      key: 'brand:linux',
      matchedBy: 'category',
    });
  });
});
