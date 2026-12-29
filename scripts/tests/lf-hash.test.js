import test from 'node:test';
import assert from 'node:assert/strict';
import { byteLengthLf, hashLfContent, normalizeToLf } from '../lib/lfHash.js';

test('CRLF and LF inputs produce identical normalised text, hash, and byte length', () => {
  const lf = '---\nslug: git-status\ntitle: "git status"\n---\n\n## What it does\nLine 1\nLine 2\n';
  const crlf = lf.replace(/\n/g, '\r\n');
  const cr = lf.replace(/\n/g, '\r');

  assert.equal(normalizeToLf(crlf), lf);
  assert.equal(normalizeToLf(cr), lf);
  assert.equal(hashLfContent(crlf), hashLfContent(lf));
  assert.equal(hashLfContent(cr), hashLfContent(lf));
  assert.equal(byteLengthLf(crlf), byteLengthLf(lf));
});
