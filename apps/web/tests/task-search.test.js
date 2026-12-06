import { describe, test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'fs/promises';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';

import { LEADING_QUESTION_PHRASES, normalizeSearchQuery } from '../lib/search/normalizer.js';
import { searchIndex } from '../lib/search/queryEngine.js';
import { getEmptyResultSuggestions } from '../lib/search/fallbackTasks.js';
import discover from '../../../scripts/stages/01-discover.js';
import parse from '../../../scripts/stages/02-parse.js';
import genSearch from '../../../scripts/stages/06-gen-search.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '../../..');

describe('Search Normalizer — Leading Phrases & Synonyms', () => {
  test('strips all 10 curated leading question phrases and flags isQuestion=true', () => {
    const samplePrefixes = [
      'how do i find large files',
      'how to see disk space',
      'how can i kill a process',
      'how would i undo last commit',
      'what is the command to copy files',
      'what command lists running containers',
      'i want to search text in files',
      'i need to check open ports',
      'can i make a script executable',
      'is there a way to check which process uses a port',
    ];

    assert.equal(LEADING_QUESTION_PHRASES.length, 10);
    for (const q of samplePrefixes) {
      const res = normalizeSearchQuery(`${q}?`);
      assert.equal(res.isQuestion, true, `Expected isQuestion=true for "${q}"`);
      assert.ok(res.strippedPhrase, `Expected strippedPhrase for "${q}"`);
      assert.ok(res.tokens.length > 0, `Expected remaining tokens for "${q}"`);
    }

    const nonQuestion = normalizeSearchQuery('grep recursive');
    assert.equal(nonQuestion.isQuestion, false);
    assert.equal(nonQuestion.strippedPhrase, null);
  });

  test('expands tokens safely using curated synonyms and rejects prototype keys', () => {
    const synonyms = {
      big: ['find', 'du'],
      port: ['lsof', 'ss'],
    };

    const res = normalizeSearchQuery('how do i find big files', synonyms);
    assert.equal(res.isQuestion, true);
    assert.ok(res.expandedTokens.includes('du'));
    assert.ok(res.synonymTargets.includes('find'));

    const protoQuery = normalizeSearchQuery('__proto__ constructor toString', synonyms);
    assert.deepEqual(protoQuery.expandedTokens, []);
  });
});

describe('Task Search — 20 Vague Queries, Type Ranking & Offline Empty Fallback', () => {
  let tmpGenDir;
  let globalIndex;

  before(async () => {
    tmpGenDir = await fs.mkdtemp(path.join(os.tmpdir(), 'ca-search-test-'));
    const context = {
      contentDir: path.join(REPO_ROOT, 'content'),
      generatedDir: tmpGenDir,
    };
    await discover(context, {});
    await parse(context, {});
    await genSearch(context, {});
    globalIndex = JSON.parse(
      await fs.readFile(path.join(tmpGenDir, 'search-index', 'global.search-index.json'), 'utf8')
    );
  });

  after(async () => {
    if (tmpGenDir) {
      await fs.rm(tmpGenDir, { recursive: true, force: true });
    }
  });

  test('evaluates 20 vague queries offline against generated global index', () => {
    const queries = [
      // Question-prefixed queries -> expected Task ranks #1 in overall results & matchedPhrase set
      { q: 'how do i find big files', expectedTask: 'how-find-large-files', expectQuestion: true },
      { q: 'how to see disk space left', expectedTask: 'how-see-disk-space', expectQuestion: true },
      {
        q: 'how can i upload a file to remote server',
        expectedTask: 'how-copy-files-over-ssh-with-scp',
        expectQuestion: true,
      },
      {
        q: 'how do i find pid blocking port 3000',
        expectedTask: 'how-check-which-process-uses-a-port',
        expectQuestion: true,
      },
      {
        q: 'how to see all open ports',
        expectedTask: 'how-check-open-ports',
        expectQuestion: true,
      },
      {
        q: 'how do i undo my last git commit',
        expectedTask: 'how-undo-last-git-commit',
        expectQuestion: true,
      },
      {
        q: 'how can i force quit a frozen program',
        expectedTask: 'how-kill-a-process',
        expectQuestion: true,
      },
      {
        q: 'how do i search for text inside files',
        expectedTask: 'how-search-text-in-files',
        expectQuestion: true,
      },
      {
        q: 'how to make a script executable',
        expectedTask: 'how-make-a-script-executable',
        expectQuestion: true,
      },
      {
        q: 'i need to fix permission denied running bash script',
        expectedTask: 'how-make-a-script-executable',
        expectQuestion: true,
      },
      {
        q: 'how do i view running containers',
        expectedTask: 'how-view-running-containers',
        expectQuestion: true,
      },
      // Non-question-prefixed vague queries -> commands rank first, expected Task #1 inside Answers
      {
        q: 'what is filling up my hard drive',
        expectedTask: 'how-find-large-files',
        expectQuestion: false,
      },
      {
        q: 'is my storage full on linux',
        expectedTask: 'how-see-disk-space',
        expectQuestion: false,
      },
      {
        q: 'transfer folder to another vps',
        expectedTask: 'how-copy-files-between-servers',
        expectQuestion: false,
      },
      {
        q: 'what is running on port 8080',
        expectedTask: 'how-check-which-process-uses-a-port',
        expectQuestion: false,
      },
      {
        q: 'list listening sockets on machine',
        expectedTask: 'how-check-open-ports',
        expectQuestion: false,
      },
      {
        q: 'rollback previous commit keep changes',
        expectedTask: 'how-undo-last-git-commit',
        expectQuestion: false,
      },
      {
        q: 'terminate hung process on linux',
        expectedTask: 'how-kill-a-process',
        expectQuestion: false,
      },
      {
        q: 'find word across all files in folder',
        expectedTask: 'how-search-text-in-files',
        expectQuestion: false,
      },
      {
        q: 'what docker services are active right now',
        expectedTask: 'how-view-running-containers',
        expectQuestion: false,
      },
    ];

    assert.equal(queries.length, 20);

    for (const tc of queries) {
      const results = searchIndex(tc.q, globalIndex);
      assert.ok(results.length > 0, `Expected results for "${tc.q}"`);

      const answers = results.filter((r) => r.type === 'task');
      const commands = results.filter((r) => r.type !== 'task');

      if (tc.expectQuestion) {
        assert.equal(
          results[0].type,
          'task',
          `Question query "${tc.q}" should rank Tasks above Commands`
        );
        const top3Answers = answers.slice(0, 3).map((a) => a.slug);
        assert.ok(
          top3Answers.includes(tc.expectedTask),
          `Expected "${tc.expectedTask}" in top-3 Answers for "${tc.q}", got: ${top3Answers.join(', ')}`
        );
      } else {
        if (commands.length > 0) {
          assert.notEqual(
            results[0].type,
            'task',
            `Non-question query "${tc.q}" should rank Commands first`
          );
        }
        const top3Answers = answers.slice(0, 3).map((a) => a.slug);
        assert.ok(
          top3Answers.includes(tc.expectedTask),
          `Expected "${tc.expectedTask}" in top-3 Answers for "${tc.q}", got: ${top3Answers.join(', ')}`
        );
      }

      const matchedEntry = answers.find((a) => a.slug === tc.expectedTask);
      assert.ok(
        matchedEntry?.matchedPhrase,
        `Expected matchedPhrase populated on "${tc.expectedTask}" for "${tc.q}"`
      );
    }
  });

  test('computes 5 closest tasks by token overlap and 6 popular tasks for zero-result queries', () => {
    const emptyHits = searchIndex('zzzznonsensequery123', globalIndex);
    assert.equal(emptyHits.length, 0);

    const suggestions = getEmptyResultSuggestions('port container space', globalIndex, {
      closestLimit: 5,
      popularLimit: 6,
    });
    assert.equal(suggestions.closestTasks.length, 5);
    assert.equal(suggestions.popularTasks.length, 6);
    assert.ok(suggestions.closestTasks[0].overlap > 0);
  });
});
