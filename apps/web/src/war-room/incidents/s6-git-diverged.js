import { buildFs } from '../kit';

const REPO = '/home/sre/checkout-service';
const FULL = 'a1b2c3d4e5f60718293a4b5c6d7e8f9012345678';

const C = {
  base: ['c41d7e0', 'release 2.14.0'],
  r1: ['e8a51b3', 'feat: new promo banner'],
  r2: ['2bd96f4', 'chore: bump deps'],
  l1: ['9f3c2ab', 'hotfix: guard null cart in checkout total'],
  l1r: ['7a1c9d2', 'hotfix: guard null cart in checkout total'],
  m: ['d09e44a', "Merge branch 'main' of github.com:acme/checkout-service"],
};

function aheadBehind(g) {
  switch (g.mode) {
    case 'diverged':
      return [1, 2];
    case 'rebased':
      return [g.pushed ? 0 : 1, 0];
    case 'merged':
      return [g.pushed ? 0 : 2, 0];
    default:
      return [0, 0];
  }
}

function headline(g) {
  switch (g.mode) {
    case 'diverged':
      return C.l1;
    case 'rebased':
      return C.l1r;
    case 'merged':
      return C.m;
    case 'reset':
      return C.r2;
    default:
      return C.l1;
  }
}

// log entries newest-first with decorations
function logEntries(g) {
  const head = (extra) => '(HEAD -> main' + (extra ? ', ' + extra : '') + ')';
  switch (g.mode) {
    case 'diverged':
      return [
        [C.l1, head('')],
        [C.base, ''],
      ];
    case 'rebased':
      return [
        [C.l1r, g.pushed ? head('origin/main') : head('')],
        [C.r2, g.pushed ? '' : '(origin/main)'],
        [C.r1, ''],
        [C.base, ''],
      ];
    case 'merged':
      return [
        [C.m, g.pushed ? head('origin/main') : head('')],
        [C.l1, ''],
        [C.r2, g.pushed ? '' : '(origin/main)'],
        [C.r1, ''],
        [C.base, ''],
      ];
    case 'reset':
      return [
        [C.r2, head('origin/main')],
        [C.r1, ''],
        [C.base, ''],
      ];
    default:
      return [
        [C.l1, head('origin/main')],
        [C.base, ''],
      ];
  }
}

function graphAll(g) {
  const L = (c, d) => '* ' + c[0] + (d ? ' ' + d : '') + ' ' + c[1];
  switch (g.mode) {
    case 'diverged':
      return [
        L(C.r2, '(origin/main)'),
        L(C.r1, ''),
        '| ' + L(C.l1, '(HEAD -> main)'),
        '|/',
        L(C.base, ''),
      ].join('\n');
    case 'rebased':
      return [
        L(C.l1r, g.pushed ? '(HEAD -> main, origin/main)' : '(HEAD -> main)'),
        L(C.r2, g.pushed ? '' : '(origin/main)'),
        L(C.r1, ''),
        L(C.base, ''),
      ].join('\n');
    case 'merged':
      return [
        '*   ' +
          C.m[0] +
          ' ' +
          (g.pushed ? '(HEAD -> main, origin/main)' : '(HEAD -> main)') +
          ' ' +
          C.m[1],
        '|\\',
        '| * ' + C.r2[0] + (g.pushed ? '' : ' (origin/main)') + ' ' + C.r2[1],
        '| * ' + C.r1[0] + ' ' + C.r1[1],
        '* | ' + C.l1[0] + ' ' + C.l1[1],
        '|/',
        L(C.base, ''),
      ].join('\n');
    case 'reset':
      return [L(C.r2, '(HEAD -> main, origin/main)'), L(C.r1, ''), L(C.base, '')].join('\n');
    default:
      return [L(C.l1, '(HEAD -> main, origin/main)'), L(C.base, '')].join('\n');
  }
}

function statusText(g, short) {
  const [ahead, behind] = aheadBehind(g);
  if (short) {
    const info =
      ahead && behind
        ? ' [ahead ' + ahead + ', behind ' + behind + ']'
        : ahead
          ? ' [ahead ' + ahead + ']'
          : behind
            ? ' [behind ' + behind + ']'
            : '';
    return '## main...origin/main' + info;
  }
  const lines = ['On branch main'];
  if (ahead && behind) {
    lines.push(
      "Your branch and 'origin/main' have diverged,",
      'and have ' + ahead + ' and ' + behind + ' different commits each, respectively.',
      '  (use "git pull" if you want to integrate the remote branch with yours)'
    );
  } else if (ahead) {
    lines.push(
      "Your branch is ahead of 'origin/main' by " +
        ahead +
        ' commit' +
        (ahead > 1 ? 's' : '') +
        '.',
      '  (use "git push" to publish your local commits)'
    );
  } else {
    lines.push("Your branch is up to date with 'origin/main'.");
  }
  lines.push('', 'nothing to commit, working tree clean');
  return lines.join('\n');
}

function doRebase(ctx, viaPull) {
  const g = ctx.s.git;
  g.mode = 'rebased';
  ctx.mark('diagnose');
  ctx.mark('isolate');
  ctx.mark('fix');
  return ctx.ok(
    (viaPull
      ? 'From github.com:acme/checkout-service\n * branch            main       -> FETCH_HEAD\n'
      : '') + 'Successfully rebased and updated refs/heads/main.'
  );
}

function doMerge(ctx, viaPull) {
  const g = ctx.s.git;
  g.mode = 'merged';
  ctx.mark('diagnose');
  ctx.mark('isolate');
  ctx.mark('fix');
  return ctx.ok(
    (viaPull
      ? 'From github.com:acme/checkout-service\n * branch            main       -> FETCH_HEAD\n'
      : '') +
      "Merge made by the 'ort' strategy.\n package.json |  2 +-\n src/promo.js | 14 ++++++++++++++\n 2 files changed, 15 insertions(+), 1 deletion(-)\n create mode 100644 src/promo.js"
  );
}

const PULL_HINT = [
  'hint: You have divergent branches and need to specify how to reconcile them.',
  'hint: You can do so by running one of the following commands sometime before',
  'hint: your next pull:',
  'hint:',
  'hint:   git config pull.rebase false  # merge',
  'hint:   git config pull.rebase true   # rebase',
  'hint:   git config pull.ff only       # fast-forward only',
  'hint:',
  'hint: You can replace "git config" with "git config --global" to set a default',
  'hint: preference for all repositories. You can also pass --rebase, --no-rebase,',
  'hint: or --ff-only on the command line to override the configured default per',
  'hint: invocation.',
  'fatal: Need to specify how to reconcile divergent branches.',
].join('\n');

export default {
  id: 'git-diverged',
  number: 6,
  title: 'Git Production Hotfix Diverged',
  tagline: 'Your hotfix is committed. origin/main moved. git pull refuses to guess.',
  severity: 'SEV-1',
  difficulty: 'Warm-up',
  tags: ['git status', 'git pull --rebase', 'git merge', 'git log --graph'],
  parSeconds: 100,
  parCommands: 5,
  slaSeconds: 480,
  supports: ['git'],
  intro: [
    '!!🚨 PAGE  SEV-1  null-cart crash in prod — hotfix 9f3c2ab cannot ship from build-prod-01',
    'You committed the hotfix locally, but main moved on the remote. The deploy tool needs a clean, reconciled main.',
    'Objective: diagnose → isolate → fix → verify. You are in ~/checkout-service. Try: git status',
  ],
  objectives: [
    { key: 'diagnose', label: 'Diagnose', desc: 'Read how local main relates to origin/main.' },
    {
      key: 'isolate',
      label: 'Isolate',
      desc: 'See exactly which commits exist on each side (and why pull refuses).',
    },
    { key: 'fix', label: 'Fix', desc: 'Reconcile the branches without losing the hotfix commit.' },
    { key: 'verify', label: 'Verify', desc: 'Show a clean tree with the hotfix intact.' },
  ],
  hints: [
    'git status tells you precisely how main relates to origin/main — read the sentence that starts with "Your branch".',
    'Local has 1 hotfix commit origin lacks; origin has 2 commits you lack. Reconcile them — do NOT discard the hotfix. git pull --rebase replays yours on top; git merge origin/main joins them.',
    'git pull --rebase → git status / git log --oneline --graph --all. Avoid git reset --hard and git push --force.',
  ],
  links: {
    errors: [{ slug: 'err-git-divergent-branches', label: 'Git: divergent branches' }],
    commands: [
      { slug: 'git', label: 'git' },
      { slug: 'git-pull', label: 'git pull' },
      { slug: 'git-rebase', label: 'git rebase' },
      { slug: 'git-merge', label: 'git merge' },
      { slug: 'git-log', label: 'git log' },
    ],
  },
  palette: {
    commands: [
      'git status',
      'git log --oneline --graph --all',
      'git fetch origin',
      'git pull',
      'git branch -vv',
      'git diff origin/main',
    ],
    tokens: [
      'git',
      'status',
      'log',
      '--oneline',
      '--graph',
      '--all',
      'pull',
      '--rebase',
      '--no-rebase',
      '--ff-only',
      'merge',
      'origin/main',
      'fetch',
      'push',
      'diff',
      'branch -vv',
      '&&',
    ],
  },
  postmortem: {
    rootCause:
      'Local main (1 hotfix commit) and origin/main (2 new commits) diverged; git pull without a reconcile strategy aborts with "Need to specify how to reconcile divergent branches".',
    fix: 'Inspected both histories with git status/log, reconciled with git pull --rebase (hotfix preserved on top of origin/main) and verified a clean tree.',
  },
  init() {
    return {
      user: 'sre',
      host: 'build-prod-01',
      home: '/home/sre',
      cwd: REPO,
      fs: buildFs({
        '/home/sre': { dir: true, o: 'sre' },
        [REPO]: { dir: true, o: 'sre' },
        [REPO + '/.git']: { dir: true, o: 'sre' },
        [REPO + '/README.md']: {
          c: '# checkout-service\nDeploys from main via ./deploy.sh (requires clean, up-to-date-with-origin tree).',
          o: 'sre',
        },
        [REPO + '/package.json']: {
          c: '{ "name": "checkout-service", "version": "2.14.0" }',
          o: 'sre',
        },
        [REPO + '/src/cart.js']: {
          c: 'export const total = (cart) => (cart?.items ?? []).reduce((s, i) => s + i.price * i.qty, 0);',
          o: 'sre',
        },
        [REPO + '/deploy.sh']: {
          c: '#!/bin/bash\n[ -z "$(git status --porcelain)" ] || exit 1\ngit fetch && git merge-base --is-ancestor origin/main HEAD || { echo "not up to date with origin/main"; exit 1; }',
          m: '0755',
          o: 'sre',
        },
      }),
      procs: [
        { pid: 1, user: 'root', cpu: 0, mem: 0.1, cmd: '/sbin/init' },
        { pid: 5501, user: 'sre', cpu: 0, mem: 0.1, cmd: '-bash', tty: 'pts/0' },
      ],
      s: { git: { mode: 'diverged', cfg: {}, pushed: false } },
    };
  },
  metrics(state) {
    const f = state.progress.fix && state.s.git.mode !== 'reset';
    return { errorRate: f ? 0.2 : 8.7, p99: f ? 190 : 410, cpu: 17, ram: 39, disk: 61 };
  },
  afterCommand(ctx) {
    if (
      ctx.cmd === 'git' &&
      ctx.state.progress.fix &&
      !(ctx.args[0] === 'push' && ctx.args.some((a) => a === '--force' || a === '-f')) &&
      ['status', 'log', 'branch', 'push', 'diff'].includes(ctx.args[0])
    )
      ctx.mark('verify');
  },
  handle(ctx) {
    if (ctx.cmd !== 'git') return undefined;
    const { args, s, state } = ctx;
    if (!state.cwd.startsWith(REPO))
      return ctx.fail('fatal: not a git repository (or any of the parent directories): .git', 128);
    const g = s.git;
    const sub = args[0];
    const rest = args.slice(1);
    const has = (...f) => rest.some((a) => f.includes(a));
    switch (sub) {
      case 'status': {
        ctx.mark('diagnose');
        return ctx.ok(statusText(g, has('-s', '-sb', '--short', '-b')));
      }
      case 'fetch':
        return ctx.ok('');
      case 'log': {
        const range = rest.find((a) => a.includes('..'));
        const oneline = has('--oneline');
        const graph = has('--graph');
        if (range) {
          ctx.mark('isolate');
          if (range === 'HEAD..origin/main' || range === 'main..origin/main') {
            const list = g.mode === 'diverged' ? [C.r2, C.r1] : [];
            return ctx.ok(list.map((c) => c[0] + ' ' + c[1]).join('\n'));
          }
          if (range === 'origin/main..HEAD' || range === 'origin/main..main') {
            const list =
              g.mode === 'diverged'
                ? [C.l1]
                : g.mode === 'rebased' && !g.pushed
                  ? [C.l1r]
                  : g.mode === 'merged' && !g.pushed
                    ? [C.m, C.l1]
                    : [];
            return ctx.ok(list.map((c) => c[0] + ' ' + c[1]).join('\n'));
          }
          return ctx.ok('');
        }
        if (graph || has('--all')) ctx.mark('isolate');
        if (graph && has('--all')) return ctx.ok(graphAll(g));
        const entries = logEntries(g);
        if (graph)
          return ctx.ok(
            entries.map(([c, d]) => '* ' + c[0] + (d ? ' ' + d : '') + ' ' + c[1]).join('\n')
          );
        if (oneline)
          return ctx.ok(entries.map(([c, d]) => c[0] + (d ? ' ' + d : '') + ' ' + c[1]).join('\n'));
        return ctx.ok(
          entries
            .map(
              ([c, d]) =>
                'commit ' +
                (c[0] + FULL).slice(0, 40) +
                (d ? ' ' + d : '') +
                '\nAuthor: SRE On-Call <sre@acme.io>\nDate:   Fri Mar 14 09:5' +
                (c[0].length % 9) +
                ':00 2025 +0000\n\n    ' +
                c[1] +
                '\n'
            )
            .join('\n')
        );
      }
      case 'diff': {
        const wantsRemote = rest.some((a) => a.includes('origin/main'));
        if (!wantsRemote) return ctx.ok('');
        ctx.mark('isolate');
        if (g.mode === 'diverged') {
          return ctx.ok(
            'diff --git a/src/promo.js b/src/promo.js\nnew file mode 100644\n--- /dev/null\n+++ b/src/promo.js\n@@ -0,0 +1,14 @@\n+export const banner = (user) => user.vip ? "VIP promo" : "Spring sale";\n+// ... (12 more lines)\ndiff --git a/src/cart.js b/src/cart.js\n--- a/src/cart.js\n+++ b/src/cart.js\n@@ -1 +1 @@\n-export const total = (cart) => (cart?.items ?? []).reduce((s, i) => s + i.price * i.qty, 0);\n+export const total = (cart) => cart.items.reduce((s, i) => s + i.price * i.qty, 0);'
          );
        }
        return ctx.ok('');
      }
      case 'branch': {
        if (has('-vv', '-v')) {
          ctx.mark('isolate');
          const [a, b] = aheadBehind(g);
          const h = headline(g);
          const info =
            a && b
              ? ' [origin/main: ahead ' + a + ', behind ' + b + ']'
              : a
                ? ' [origin/main: ahead ' + a + ']'
                : ' [origin/main]';
          return ctx.ok('* main ' + h[0] + info + ' ' + h[1]);
        }
        return ctx.ok('* main');
      }
      case 'remote':
        return ctx.ok(
          'origin\tgit@github.com:acme/checkout-service.git (fetch)\norigin\tgit@github.com:acme/checkout-service.git (push)'
        );
      case 'reflog': {
        const h = headline(g);
        return ctx.ok(
          h[0] +
            ' HEAD@{0}: ' +
            (g.mode === 'diverged' ? 'commit: ' : 'pull: ') +
            h[1] +
            '\nc41d7e0 HEAD@{1}: pull: Fast-forward'
        );
      }
      case 'config': {
        const key = rest.find((a) => !a.startsWith('-'));
        const val = rest.filter((a) => !a.startsWith('-'))[1];
        if (!key) return ctx.fail('usage: git config [<options>]');
        if (val === undefined) return ctx.ok(g.cfg[key] !== undefined ? g.cfg[key] : '');
        g.cfg[key] = val;
        return ctx.ok('');
      }
      case 'pull': {
        if (g.mode !== 'diverged') return ctx.ok('Already up to date.');
        const rebase = has('--rebase', '-r', '--rebase=true', '--rebase=merges');
        const noRebase = has('--no-rebase', '--rebase=false');
        const ffOnly = has('--ff-only');
        if (rebase) return doRebase(ctx, true);
        if (noRebase) return doMerge(ctx, true);
        if (ffOnly || g.cfg['pull.ff'] === 'only') {
          ctx.mark('diagnose');
          ctx.mark('isolate');
          return ctx.fail(
            'From github.com:acme/checkout-service\n * branch            main       -> FETCH_HEAD\nfatal: Not possible to fast-forward, aborting.',
            128
          );
        }
        if (g.cfg['pull.rebase'] === 'true') return doRebase(ctx, true);
        if (g.cfg['pull.rebase'] === 'false') return doMerge(ctx, true);
        ctx.mark('diagnose');
        ctx.mark('isolate');
        return ctx.fail(PULL_HINT, 128);
      }
      case 'merge': {
        if (has('--abort'))
          return ctx.fail('fatal: There is no merge in progress (MERGE_HEAD missing).', 128);
        if (!rest.some((a) => a.includes('origin/main') || a === '@{u}' || a === 'FETCH_HEAD'))
          return ctx.fail(
            'fatal: No remote-tracking branch specified. Try: git merge origin/main',
            128
          );
        if (g.mode !== 'diverged') return ctx.ok('Already up to date.');
        if (has('--ff-only')) {
          ctx.mark('diagnose');
          return ctx.fail('fatal: Not possible to fast-forward, aborting.', 128);
        }
        return doMerge(ctx, false);
      }
      case 'rebase': {
        if (has('--abort', '--continue')) return ctx.fail('fatal: No rebase in progress?', 128);
        if (!rest.some((a) => a.includes('origin/main') || a === '@{u}'))
          return ctx.fail('fatal: invalid upstream (try: git rebase origin/main)', 128);
        if (g.mode !== 'diverged') return ctx.ok('Current branch main is up to date.');
        return doRebase(ctx, false);
      }
      case 'reset': {
        if (has('--hard') && rest.some((a) => a.includes('origin/main') || a === '@{u}')) {
          if (g.mode === 'diverged') {
            g.mode = 'reset';
            ctx.mark('fix');
            ctx.penalize(
              350,
              'git reset --hard discarded the unpushed hotfix commit 9f3c2ab (recoverable only via reflog)',
              { rankCap: 'B', lostWork: true }
            );
          }
          return ctx.ok('HEAD is now at ' + C.r2[0] + ' ' + C.r2[1]);
        }
        return ctx.ok('');
      }
      case 'push': {
        const force = has('--force', '-f');
        const lease = has('--force-with-lease');
        if (g.mode === 'diverged') {
          ctx.mark('diagnose');
          if (force) {
            g.mode = 'forced';
            ctx.mark('isolate');
            ctx.mark('fix');
            ctx.penalize(
              400,
              "force-push overwrote 2 teammates' commits on origin/main (e8a51b3, 2bd96f4)",
              { rankCap: 'B', lostWork: true }
            );
            return ctx.ok(
              'To github.com:acme/checkout-service.git\n + 2bd96f4...9f3c2ab main -> main (forced update)'
            );
          }
          ctx.mark('isolate');
          return ctx.fail(
            'To github.com:acme/checkout-service.git\n ! [rejected]        main -> main (' +
              (lease ? 'stale info' : 'fetch first') +
              ")\nerror: failed to push some refs to 'github.com:acme/checkout-service.git'\nhint: Updates were rejected because the remote contains work that you do not\nhint: have locally. Integrate the remote changes (e.g. 'git pull ...') before pushing again.",
            1
          );
        }
        const [ahead] = aheadBehind(g);
        if (!ahead) return ctx.ok('Everything up-to-date');
        g.pushed = true;
        return ctx.ok(
          'To github.com:acme/checkout-service.git\n   2bd96f4..' +
            headline(g)[0] +
            '  main -> main'
        );
      }
      case 'stash':
        return ctx.ok('No local changes to save');
      case 'add':
        return ctx.ok('');
      case 'commit':
        return ctx.ok('On branch main\nnothing to commit, working tree clean');
      case 'checkout':
      case 'switch':
        return ctx.ok("Already on 'main'");
      default:
        return ctx.fail(
          "git: '" +
            (sub || '') +
            "' is not simulated here. Try: status, log, diff, fetch, pull, merge, rebase, push, branch -vv, config, reflog."
        );
    }
  },
};
