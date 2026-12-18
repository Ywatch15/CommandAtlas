import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import validate from '../stages/03-validate.js';

function makeBaseContext(errorRecords) {
  return {
    records: [
      {
        slug: 'bash',
        type: 'category',
        path: 'content/categories/bash.md',
        folder: null,
        frontmatter: {
          slug: 'bash',
          name: 'Bash',
          description: 'Bash shell',
          status: 'draft',
          parent: null,
        },
        body: '',
      },
      {
        slug: 'echo',
        type: 'command',
        path: 'content/commands/bash/echo.md',
        folder: 'bash',
        frontmatter: {
          slug: 'echo',
          name: 'echo',
          category: 'bash',
          difficulty: 'beginner',
          supportedOS: ['linux'],
          status: 'draft',
        },
        body: [
          'What is it?',
          'Why does it exist?',
          'Syntax',
          'Flags',
          'Examples',
          'Real-World Scenarios',
          'When should it NOT be used?',
          'Alternatives',
          'How it works internally',
          'Performance Notes',
          'Security Notes',
          'Common Mistakes',
          'Best Practices',
          'Interview Questions',
          'Practice Problems',
          'References',
        ]
          .map((s) => `## ${s}\ntext`)
          .join('\n\n'),
      },
      ...errorRecords,
    ],
  };
}

function makeValidError(slug = 'err-test-one', overrides = {}) {
  const { body: customBody, ...fmOverrides } = overrides;
  return {
    slug,
    type: 'error',
    path: `content/errors/bash/${slug}.md`,
    folder: 'bash',
    frontmatter: {
      slug,
      title: 'Test error',
      tool: 'bash',
      category: 'bash',
      platforms: ['any'],
      difficulty: 'beginner',
      signatures: [`test error signature ${slug} <x>`],
      alsoSeenAs: ['one', 'two', 'three'],
      commands: ['echo'],
      status: 'draft',
      ...fmOverrides,
    },
    body:
      customBody ??
      [
        '## What it means\nMeaning.',
        '## Likely causes\n1. Cause.',
        '## How to fix it\n1. Run:\n```bash\necho ok\n```\n> ok',
        '## See also\n- [echo](/command/echo)',
      ].join('\n\n'),
  };
}

describe('Error Schema Validator Fixtures', () => {
  it('accepts a valid error record', async () => {
    const ctx = makeBaseContext([makeValidError()]);
    await assert.doesNotReject(() => validate(ctx, {}));
  });

  it('rejects unknown command slug in error frontmatter', async () => {
    const ctx = makeBaseContext([makeValidError('err-bad-cmd', { commands: ['nonexistent-cmd'] })]);
    await assert.rejects(
      () => validate(ctx, {}),
      (err) =>
        err.isValidationError && err.failures.some((f) => f.rule === 'R08-error-commands-exist')
    );
  });

  it('rejects missing required body section in error', async () => {
    const ctx = makeBaseContext([
      makeValidError('err-missing-sec', {
        body: '## What it means\nMeaning.\n\n## How to fix it\nFix.\n\n## See also\n- link',
      }),
    ]);
    await assert.rejects(
      () => validate(ctx, {}),
      (err) =>
        err.isValidationError && err.failures.some((f) => f.rule === 'R12-body-sections-present')
    );
  });

  it('rejects duplicate normalised signature across two error files', async () => {
    const ctx = makeBaseContext([
      makeValidError('err-dup-a', { signatures: ['fatal: cannot open /var/log/a.log'] }),
      makeValidError('err-dup-b', { signatures: ['fatal: cannot open /tmp/b.log'] }),
    ]);
    await assert.rejects(
      () => validate(ctx, {}),
      (err) =>
        err.isValidationError &&
        err.failures.some((f) => f.rule === 'R18-duplicate-error-signature')
    );
  });

  it('rejects error with zero signatures', async () => {
    const ctx = makeBaseContext([makeValidError('err-no-sigs', { signatures: [] })]);
    await assert.rejects(
      () => validate(ctx, {}),
      (err) =>
        err.isValidationError &&
        err.failures.some(
          (f) => f.rule === 'R05-required-fields' || f.rule === 'R18-error-signatures'
        )
    );
  });
});
