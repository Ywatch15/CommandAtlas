import { buildFs } from '../kit.js';

/**
 * Shared stateful scenario builder for Incidents #7–#24.
 * Supports authentic Diagnose -> Isolate -> Fix -> Verify shell workflows,
 * flexible flag/alias matching (e.g. `kubectl get po` / `pods`, `ss -tulpn` / `-lntp`),
 * live metrics derived from state, and grounded CommandAtlas error/command links.
 */
export function buildIncidentScenario(cfg) {
  return {
    id: cfg.id,
    number: cfg.number,
    title: cfg.title,
    tagline: cfg.tagline,
    severity: cfg.severity,
    difficulty: cfg.difficulty,
    tags: cfg.tags,
    parSeconds: cfg.parSeconds || 180,
    parCommands: cfg.parCommands || 6,
    slaSeconds: cfg.slaSeconds || 600,
    supports: cfg.supports,
    intro: cfg.intro,
    objectives: [
      { key: 'diagnose', label: 'Diagnose', desc: cfg.objectives.diagnose },
      { key: 'isolate', label: 'Isolate', desc: cfg.objectives.isolate },
      { key: 'fix', label: 'Fix', desc: cfg.objectives.fix },
      { key: 'verify', label: 'Verify', desc: cfg.objectives.verify },
    ],
    hints: cfg.hints,
    links: cfg.links,
    palette: cfg.palette,
    postmortem: cfg.postmortem,
    init() {
      return {
        user: cfg.user || 'sre',
        host: cfg.host,
        home: '/home/sre',
        cwd: cfg.cwd || '/home/sre',
        fs: buildFs(cfg.fs || {}, cfg.user || 'sre'),
        procs: cfg.procs || [
          {
            pid: 1,
            user: 'root',
            cpu: 0.0,
            mem: 0.1,
            cmd: '/sbin/init',
            start: 'Feb01',
            stat: 'Ss',
          },
          {
            pid: 701,
            user: 'root',
            cpu: 0.0,
            mem: 0.1,
            cmd: 'sshd: /usr/sbin/sshd -D',
            start: 'Feb01',
            stat: 'Ss',
          },
        ],
        s: {
          diagnosed: false,
          isolated: false,
          fixed: false,
          verified: false,
          ...(cfg.state || {}),
        },
      };
    },
    handle(ctx) {
      const full = [ctx.cmd, ...(ctx.args || [])].join(' ').replace(/\s+/g, ' ').trim();
      const lower = full.toLowerCase();

      // Normalize common valid CLI aliases so engineers aren't punished for shorthand
      const normalized = lower
        .replace(/^kubectl\s+get\s+po\b/, 'kubectl get pods')
        .replace(/^ss\s+-lntp\b/, 'ss -tulpn')
        .replace(/^ss\s+-tlnp\b/, 'ss -tulpn')
        .replace(/^ss\s+-tulnp\b/, 'ss -tulpn')
        .replace(/^netstat\s+-tulpn\b/, 'ss -tulpn')
        .replace(/^docker\s+container\s+ls\b/, 'docker ps');

      for (const step of cfg.handlers) {
        const hit = step.match.some((m) =>
          m instanceof RegExp
            ? m.test(full) || m.test(normalized)
            : normalized.includes(m.toLowerCase())
        );
        if (!hit) continue;

        if (step.stage === 'diagnose') {
          ctx.s.diagnosed = true;
          ctx.mark('diagnose');
        } else if (step.stage === 'isolate') {
          ctx.s.diagnosed = true;
          ctx.s.isolated = true;
          ctx.mark('diagnose');
          ctx.mark('isolate');
        } else if (step.stage === 'fix') {
          ctx.s.diagnosed = true;
          ctx.s.isolated = true;
          ctx.s.fixed = true;
          ctx.mark('diagnose');
          ctx.mark('isolate');
          ctx.mark('fix');
        } else if (step.stage === 'verify') {
          if (!ctx.s.fixed) {
            return ctx.fail(step.beforeFixOut || step.out);
          }
          ctx.s.verified = true;
          ctx.mark('verify');
          return ctx.ok(step.afterFixOut || step.out);
        }

        if (step.requireFix && !ctx.s.fixed) {
          return ctx.fail(step.beforeFixOut || step.out);
        }
        const output = ctx.s.fixed && step.afterFixOut !== undefined ? step.afterFixOut : step.out;
        return step.fail && !ctx.s.fixed ? ctx.fail(output) : ctx.ok(output);
      }

      return undefined;
    },
    afterCommand(ctx) {
      if (ctx.s.fixed && ctx.s.verified) {
        ctx.mark('verify');
      }
    },
    metrics(state) {
      const s = state.s || {};
      const m = cfg.metrics || {
        badErr: 62,
        badP99: 4200,
        badCpu: 88,
        badMem: 82,
        goodErr: 0.1,
        goodP99: 42,
        goodCpu: 24,
        goodMem: 38,
      };
      if (s.fixed) {
        return {
          status: s.verified ? 'healthy' : 'recovering',
          errorRate: m.goodErr,
          p99Ms: m.goodP99,
          cpuPct: m.goodCpu,
          memPct: m.goodMem,
          banner: s.verified
            ? 'Service healthy — SLA restored'
            : 'Fix applied — run verification check',
        };
      }
      return {
        status: 'down',
        errorRate: m.badErr,
        p99Ms: m.badP99,
        cpuPct: m.badCpu,
        memPct: m.badMem,
        banner: cfg.downBanner || 'Active incident — SLA burning',
      };
    },
  };
}
