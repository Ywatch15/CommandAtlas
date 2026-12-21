import fs from 'node:fs/promises';
import path from 'node:path';

export default async function genVisuals(context) {
  const { generatedDir, visuals = [] } = context;
  const outDir = path.join(generatedDir, 'visuals');
  await fs.mkdir(outDir, { recursive: true });
  await fs.writeFile(
    path.join(outDir, 'all.json'),
    JSON.stringify({ scenarios: visuals }, null, 2),
    'utf8'
  );
  console.log(` → ${visuals.length} visual scenario(s) written`);
}
