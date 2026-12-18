import fs from 'fs/promises';
import path from 'path';
import { parse as parseYaml } from 'yaml';
import { computeTopicGraphAndLayout } from '../../packages/shared/atlas.js';

export default async function genAtlas(context, _options) {
  const layout = computeTopicGraphAndLayout(context.records || []);

  let badges = [];
  if (context.contentDir) {
    try {
      const raw = await fs.readFile(path.join(context.contentDir, 'badges.yaml'), 'utf-8');
      const parsed = parseYaml(raw);
      if (Array.isArray(parsed?.badges)) {
        badges = parsed.badges;
      }
    } catch {
      // Optional badges.yaml
    }
  }

  const atlas = {
    ...layout,
    badges,
  };

  await fs.mkdir(context.generatedDir, { recursive: true });
  await fs.writeFile(
    path.join(context.generatedDir, 'atlas.json'),
    JSON.stringify(atlas, null, 2),
    'utf-8'
  );

  context.atlas = atlas;
  process.stdout.write(
    ` → ${atlas.nodes.length} topic(s), ${atlas.edges.length} edge(s), ${badges.length} badge(s)`
  );
}
