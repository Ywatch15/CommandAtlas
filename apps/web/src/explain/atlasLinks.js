// Zero-404 link resolver for the CommandAtlas manifest.
// Only slugs that exist in atlasInventory.json ever produce an href; everything else
// returns null so the UI can show the "Atlas Corpus" fallback badge instead of a dead link.
import inventory from './atlasInventory.json';

const SLUGS = new Set(inventory.commands);
const ALIASES = inventory.aliases || {};

export function resolveCommandAtlasHref(kind, slug) {
  if (kind !== 'command' || typeof slug !== 'string') return null;
  const clean = slug.trim().toLowerCase().replace(/^.*\//, '');
  if (!/^[a-z0-9][a-z0-9._+-]*$/.test(clean)) return null;
  const resolved = ALIASES[clean] || clean;
  if (!SLUGS.has(resolved)) return null;
  return `${inventory.basePath}/${encodeURIComponent(resolved)}`;
}

export function atlasManifestSize() {
  return SLUGS.size;
}
