import fs from 'node:fs';
import path from 'node:path';
import { validateAndBuildAcademy } from '../lib/academy.js';

export default async function genAcademy(context) {
  const result = validateAndBuildAcademy(
    context.contentDir,
    context.records || [],
    context.visuals || []
  );

  if (result.failures.length > 0) {
    const err = new Error('Academy content validation failed');
    err.isValidationError = true;
    err.failures = result.failures;
    throw err;
  }

  context.academy = result.data;
  const outPath = path.join(context.generatedDir, 'academy.json');
  fs.mkdirSync(context.generatedDir, { recursive: true });
  fs.writeFileSync(outPath, `${JSON.stringify(result.data, null, 2)}\n`, 'utf8');
}
