import fs from 'node:fs';
import path from 'node:path';
import { validateAndBuildRoadmaps } from '../lib/roadmaps.js';

export default async function genRoadmaps(context) {
  const builders = [];
  if (context.packs instanceof Map) {
    for (const pack of context.packs.values()) {
      for (const b of pack.builders || []) builders.push(b);
    }
  }
  const result = validateAndBuildRoadmaps(
    context.contentDir,
    context.records || [],
    context.visuals || [],
    builders
  );

  for (const w of result.warnings) {
    console.warn(`  ⚠ [${w.rule}] ${w.file}: ${w.message}`);
  }

  if (result.failures.length > 0) {
    const err = new Error('Roadmap content validation failed');
    err.isValidationError = true;
    err.failures = result.failures;
    throw err;
  }

  const outDir = path.join(context.generatedDir, 'packs', 'roadmaps');
  fs.mkdirSync(outDir, { recursive: true });
  for (const pack of result.packs) {
    fs.writeFileSync(
      path.join(outDir, `${pack.slug}.json`),
      `${JSON.stringify(pack, null, 2)}\n`,
      'utf8'
    );
  }
  fs.writeFileSync(
    path.join(outDir, 'index.json'),
    `${JSON.stringify({ roadmaps: result.index }, null, 2)}\n`,
    'utf8'
  );
  context.roadmaps = result.index;
  process.stdout.write(` → ${result.packs.length} roadmap pack(s) written`);
}
