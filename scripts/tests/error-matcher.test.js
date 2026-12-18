import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  normaliseErrorInput,
  matchError,
  getClosestErrors,
  extractCandidateLines,
} from '../../packages/shared/errorMatcher.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '../..');

describe('Error Matcher — Normaliser, Scorer & Multi-line Selection', () => {
  it('strips ANSI codes, lowercases, and replaces paths/IPs/UUIDs/hex/versions/digits with <x>', () => {
    const raw =
      '\u001b[31mERROR\u001b[0m [v2.4.1] host 192.168.1.42:8080 id 550e8400-e29b-41d4-a716-446655440000 commit deadbeef1234 path /var/log/app.log win C:\\Users\\alex\\app.conf "quoted"';
    const norm = normaliseErrorInput(raw);
    assert.ok(!norm.includes('\u001b'));
    assert.ok(!norm.includes('192.168.1.42'));
    assert.ok(!norm.includes('550e8400'));
    assert.ok(!norm.includes('deadbeef1234'));
    assert.ok(!norm.includes('/var/log/app.log'));
    assert.ok(!norm.includes('c:\\users'));
    assert.ok(!norm.includes('"quoted"'));
    assert.ok(!norm.includes('2.4.1'));
    assert.ok(norm.includes('<x>'));
    assert.ok(norm.startsWith('error'));
  });

  it('ignores stack-trace noise lines when extracting candidate lines', () => {
    const multi = [
      'Traceback (most recent call last):',
      '  File "/app/main.py", line 12, in <module>',
      '    at Object.openSync (node:fs:581:18)',
      'Error: EACCES: permission denied, open "/data/state.json"',
    ].join('\n');
    const lines = extractCandidateLines(multi);
    assert.equal(lines.length, 1);
    assert.match(lines[0], /EACCES/);
  });

  it('scores exact=1.0, containment=0.9, Jaccard>=0.55 in [0.4, 0.85], alsoSeenAs<=0.6, and <0.4 returns []', () => {
    const entries = [
      {
        slug: 'err-sample',
        title: 'sample error',
        tool: 'sample',
        category: 'linux',
        signatures: ['failed to open socket on port <x> for service <x>'],
        alsoSeenAs: ['daemon could not bind network listener socket'],
      },
    ];

    const exact = matchError('failed to open socket on port 8080 for service "api"', entries);
    assert.equal(exact[0].score, 1.0);
    assert.equal(exact[0].confidence, 'Exact');

    const contained = matchError(
      'WARN startup: failed to open socket on port 8080 for service "api" during boot',
      entries
    );
    assert.equal(contained[0].score, 0.9);
    assert.equal(contained[0].confidence, 'Close');

    const jaccardHit = matchError('failed open socket port service', entries);
    assert.ok(jaccardHit.length === 1);
    assert.ok(jaccardHit[0].score >= 0.4 && jaccardHit[0].score <= 0.85);

    const alsoHit = matchError('daemon could not bind network listener socket', entries);
    assert.ok(alsoHit.length === 1);
    assert.ok(alsoHit[0].score <= 0.6);

    const miss = matchError('completely unrelated browser javascript syntax issue', entries);
    assert.deepEqual(miss, []);
  });

  it('returns closest 5 errors for no-match fallback', () => {
    const entries = Array.from({ length: 7 }, (_, i) => ({
      slug: `err-test-${i}`,
      title: `error ${i}`,
      tool: 'bash',
      category: 'bash',
      signatures: [`error ${i} permission`],
      alsoSeenAs: [],
    }));
    const closest = getClosestErrors('permission', entries, 5);
    assert.equal(closest.length, 5);
  });
});

describe('Error Matcher — Golden Fixture Suite (>=100 positive, >=30 negative)', async () => {
  const fixtureRaw = await fs.readFile(
    path.join(ROOT, 'tests', 'fixtures', 'error-matching.json'),
    'utf-8'
  );
  const fixture = JSON.parse(fixtureRaw);

  const indexRaw = await fs.readFile(
    path.join(ROOT, 'generated', 'search-index', 'global.search-index.json'),
    'utf-8'
  );
  const globalIndex = JSON.parse(indexRaw);
  const errorEntries = globalIndex.errors || [];

  it('has >= 100 positive cases and >= 30 negative cases', () => {
    assert.ok(
      fixture.positive.length >= 100,
      `Expected >= 100 positive, got ${fixture.positive.length}`
    );
    assert.ok(
      fixture.negative.length >= 30,
      `Expected >= 30 negative, got ${fixture.negative.length}`
    );
    assert.ok(
      errorEntries.length >= 10,
      `Expected >= 10 error entries, got ${errorEntries.length}`
    );
  });

  it('achieves precision@1 >= 95% and precision@3 = 100% on positive cases', () => {
    let top1Hits = 0;
    let top3Hits = 0;
    const p1Failures = [];
    const p3Failures = [];

    for (const tc of fixture.positive) {
      const matches = matchError(tc.input, errorEntries);
      if (matches[0]?.slug === tc.expectedSlug) {
        top1Hits += 1;
      } else {
        p1Failures.push({
          input: tc.input,
          expected: tc.expectedSlug,
          got: matches.map((m) => `${m.slug}(${m.score})`),
        });
      }

      if (matches.some((m) => m.slug === tc.expectedSlug)) {
        top3Hits += 1;
      } else {
        p3Failures.push({
          input: tc.input,
          expected: tc.expectedSlug,
          got: matches.map((m) => `${m.slug}(${m.score})`),
        });
      }
    }

    const p1 = (top1Hits / fixture.positive.length) * 100;
    const p3 = (top3Hits / fixture.positive.length) * 100;

    if (p1Failures.length > 0) {
      console.log('Precision@1 mismatches:', JSON.stringify(p1Failures, null, 2));
    }
    if (p3Failures.length > 0) {
      console.log('Precision@3 failures:', JSON.stringify(p3Failures, null, 2));
    }
    console.log(
      `Error Matcher Golden Results: ${top1Hits}/${fixture.positive.length} P@1 (${p1.toFixed(1)}%), ${top3Hits}/${fixture.positive.length} P@3 (${p3.toFixed(1)}%)`
    );

    assert.ok(p1 >= 95, `Precision@1 ${p1.toFixed(1)}% < 95%`);
    assert.equal(p3, 100, `Precision@3 ${p3.toFixed(1)}% != 100%`);
  });

  it('returns zero results for all >= 30 negative inputs', () => {
    const falsePositives = [];
    for (const input of fixture.negative) {
      const matches = matchError(input, errorEntries);
      if (matches.length > 0) {
        falsePositives.push({
          input,
          got: matches.map((m) => `${m.slug}(${m.score})`),
        });
      }
    }
    if (falsePositives.length > 0) {
      console.log('Negative false positives:', JSON.stringify(falsePositives, null, 2));
    }
    assert.equal(
      falsePositives.length,
      0,
      `Expected 0 false positives on negative inputs, got ${falsePositives.length}`
    );
  });
});
