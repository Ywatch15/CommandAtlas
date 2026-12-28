import { buildFs } from '../kit';

const VALUE_FLAGS = [
  '-n',
  '--namespace',
  '-o',
  '--output',
  '--replicas',
  '--patch',
  '--type',
  '-c',
  '--container',
  '--tail',
  '--sort-by',
  '--limits',
  '--requests',
  '-l',
  '--selector',
  '--since',
  '--field-selector',
];
const OOM_SUFFIXES = ['x2k4m', 'q8w7n', 'h5r2t', 'b9v3c', 'n7j1d'];
const OK_SUFFIXES = ['m4k7p', 't9c2z', 'v6d8x', 'r3f5g'];

function parseKube(args) {
  const out = { sub: null, pos: [], f: {}, bool: new Set() };
  for (let i = 0; i < args.length; i += 1) {
    const a = args[i];
    if (a.startsWith('--') && a.includes('=')) {
      const [k, ...v] = a.split('=');
      out.f[k] = v.join('=');
      if (k === '--limits' || k === '--requests') out.f[k] = v.join('=');
      continue;
    }
    if (a === '-p' && out.sub === 'logs') {
      out.bool.add('--previous');
      continue;
    }
    if (a === '-p') {
      out.f['--patch'] = args[i + 1];
      i += 1;
      continue;
    }
    if (VALUE_FLAGS.includes(a)) {
      out.f[a] = args[i + 1];
      i += 1;
      continue;
    }
    if (a === '-A') {
      out.bool.add('--all-namespaces');
      continue;
    }
    if (a.startsWith('-')) {
      out.bool.add(a);
      continue;
    }
    if (!out.sub) out.sub = a;
    else out.pos.push(a);
  }
  out.ns = out.f['-n'] || out.f['--namespace'] || 'prod';
  out.all = out.bool.has('--all-namespaces');
  out.output = out.f['-o'] || out.f['--output'] || '';
  return out;
}

function ordersPods(s) {
  if (s.replicas <= 0) return [];
  if (s.fixed) {
    return Array.from({ length: s.replicas }, (_, i) => ({
      name: 'orders-api-6b8d4f7c9-' + OK_SUFFIXES[i % OK_SUFFIXES.length],
      ready: '1/1',
      status: 'Running',
      restarts: '0',
      age: '19s',
      ip: '10.244.3.' + (60 + i),
      node: 'ip-10-0-3-41.ec2.internal',
      orders: true,
    }));
  }
  const name = 'orders-api-7d9f8b6c5-' + OOM_SUFFIXES[s.gen % OOM_SUFFIXES.length];
  const fresh = s.gen > 0;
  return [
    {
      name,
      ready: '0/1',
      status: 'CrashLoopBackOff',
      restarts: fresh ? '1 (9s ago)' : '14 (63s ago)',
      age: fresh ? '41s' : '52m',
      ip: '10.244.3.57',
      node: 'ip-10-0-3-41.ec2.internal',
      orders: true,
      crash: true,
    },
  ];
}

const OTHER_PODS = [
  {
    name: 'cart-api-5f6c8d9b7-jq4lz',
    ready: '1/1',
    status: 'Running',
    restarts: '0',
    age: '3d4h',
    ip: '10.244.1.12',
    node: 'ip-10-0-1-18.ec2.internal',
  },
  {
    name: 'payments-api-69d7b8c4f-8xk2p',
    ready: '1/1',
    status: 'Running',
    restarts: '0',
    age: '3d4h',
    ip: '10.244.2.31',
    node: 'ip-10-0-2-77.ec2.internal',
  },
  {
    name: 'redis-0',
    ready: '1/1',
    status: 'Running',
    restarts: '0',
    age: '21d',
    ip: '10.244.1.5',
    node: 'ip-10-0-1-18.ec2.internal',
  },
];
const SYSTEM_PODS = [
  { name: 'coredns-76f75df574-7k2mv', ready: '1/1', status: 'Running', restarts: '0', age: '41d' },
  { name: 'kube-proxy-9d8cz', ready: '1/1', status: 'Running', restarts: '0', age: '41d' },
];

function podsFor(s, ns) {
  if (ns === 'prod') return [...ordersPods(s), ...OTHER_PODS];
  if (ns === 'kube-system') return SYSTEM_PODS;
  return [];
}

function findOrdersPod(ctx, ref) {
  const pods = ordersPods(ctx.s);
  if (!ref) return null;
  const name = ref.replace(/^pod\//, '').replace(/^(deploy|deployment|deployment\.apps)\//, '');
  if (name === 'orders-api') return pods[0] || null;
  return pods.find((p) => p.name === name || p.name.startsWith(name)) || null;
}

function memMi(str) {
  const m = String(str).match(/^(\d+(?:\.\d+)?)(Ki|Mi|Gi|M|G)?$/);
  if (!m) return null;
  const n = parseFloat(m[1]);
  const mult = { Ki: 1 / 1024, Mi: 1, Gi: 1024, M: 0.95, G: 953.7, undefined: 1 / (1024 * 1024) }[
    m[2]
  ];
  return Math.round(n * mult);
}

function findLimit(node) {
  if (node === null || typeof node !== 'object') return null;
  if (Array.isArray(node)) {
    for (const item of node) {
      if (
        item &&
        typeof item === 'object' &&
        typeof item.path === 'string' &&
        item.path.includes('limits/memory') &&
        item.value
      )
        return item.value;
      const r = findLimit(item);
      if (r) return r;
    }
    return null;
  }
  if (node.limits && node.limits.memory) return node.limits.memory;
  for (const v of Object.values(node)) {
    const r = findLimit(v);
    if (r) return r;
  }
  return null;
}

function applyLimit(ctx, mi) {
  const s = ctx.s;
  s.limitMi = mi;
  s.gen += 1;
  if (mi >= 320) {
    s.fixed = true;
    s.fixKind = 'limit';
    ctx.mark('fix');
  }
}

function deployTable(ctx, s) {
  const up = s.fixed ? s.replicas : 0;
  return ctx.table([
    ['NAME', 'READY', 'UP-TO-DATE', 'AVAILABLE', 'AGE'],
    ['cart-api', '1/1', '1', '1', '41d'],
    ['orders-api', up + '/' + s.replicas, s.replicas, up, '41d'],
    ['payments-api', '1/1', '1', '1', '41d'],
  ]);
}

function deployYaml(s) {
  return [
    'apiVersion: apps/v1',
    'kind: Deployment',
    'metadata:',
    '  name: orders-api',
    '  namespace: prod',
    'spec:',
    '  replicas: ' + s.replicas,
    '  template:',
    '    spec:',
    '      containers:',
    '      - name: orders-api',
    '        image: registry.internal/orders-api:3.8.2',
    '        resources:',
    '          limits:',
    '            cpu: 500m',
    '            memory: ' + s.limitMi + 'Mi',
    '          requests:',
    '            cpu: 250m',
    '            memory: 128Mi',
    'status:',
    '  replicas: ' + s.replicas,
    '  availableReplicas: ' + (s.fixed ? s.replicas : 0),
    '  unavailableReplicas: ' + (s.fixed ? 0 : s.replicas),
  ].join('\n');
}

function verifyIfHealthy(ctx) {
  const pods = ordersPods(ctx.s);
  if (ctx.s.fixed && pods.length && pods.every((p) => p.status === 'Running')) ctx.mark('verify');
}

export default {
  id: 'k8s-oomkilled',
  number: 2,
  title: 'Kubernetes Orders Pod OOMKilled',
  tagline: 'orders-api keeps dying in prod. Restart count: 14 and climbing.',
  severity: 'SEV-1',
  difficulty: 'Intermediate',
  tags: ['kubectl', 'describe', 'logs --previous', 'patch'],
  parSeconds: 210,
  parCommands: 8,
  slaSeconds: 720,
  supports: ['kubectl'],
  intro: [
    '!!🚨 PAGE  SEV-1  orders-api CrashLoopBackOff (prod / cluster prod-use1)',
    'Order placement is failing for ~40% of requests. kubectl context is set to namespace "prod".',
    'Objective: diagnose → isolate → fix → verify. Try: kubectl get pods',
  ],
  objectives: [
    {
      key: 'diagnose',
      label: 'Diagnose',
      desc: 'Find out why the container dies (last state, exit code, previous logs).',
    },
    {
      key: 'isolate',
      label: 'Isolate',
      desc: 'Locate the resource setting that causes it on the Deployment.',
    },
    {
      key: 'fix',
      label: 'Fix',
      desc: 'Give the workload what it needs (patch / set resources / scale).',
    },
    { key: 'verify', label: 'Verify', desc: 'Show the pod is Running and Ready.' },
  ],
  hints: [
    'Status says CrashLoopBackOff, which is a symptom. Ask Kubernetes why the last container died: kubectl describe pod <name> and kubectl logs <name> --previous.',
    'Exit Code 137 + Reason OOMKilled = the container exceeded its memory limit (256Mi) while warming its cache. Check the Deployment resources.',
    'kubectl set resources deployment orders-api --limits=memory=512Mi   (or kubectl patch …), then kubectl get pods.',
  ],
  links: {
    errors: [{ slug: 'err-k8s-oomkilled', label: 'Kubernetes: OOMKilled' }],
    commands: [
      { slug: 'kubectl', label: 'kubectl' },
      { slug: 'kubectl-describe', label: 'kubectl describe' },
      { slug: 'kubectl-logs', label: 'kubectl logs' },
      { slug: 'kubectl-patch', label: 'kubectl patch' },
      { slug: 'kubectl-scale', label: 'kubectl scale' },
    ],
  },
  palette: {
    commands: [
      'kubectl get pods',
      'kubectl get deploy',
      'kubectl get events --sort-by=.lastTimestamp',
      'kubectl top pods',
      'kubectl rollout status deploy/orders-api',
      'kubectl get pods -A',
    ],
    tokens: [
      'kubectl',
      'get',
      'describe',
      'logs',
      'pod',
      'deploy',
      'deployment',
      'orders-api',
      '--previous',
      '-n prod',
      '-o yaml',
      'patch',
      'scale',
      '--replicas=3',
      'set resources',
      '--limits=memory=512Mi',
      'rollout status',
    ],
  },
  postmortem: {
    rootCause:
      'orders-api 3.8.2 warms a larger product cache; its 256Mi memory limit was hit, the kernel OOM-killed the container (exit 137) and kubelet put it in CrashLoopBackOff.',
    fix: 'Raised the Deployment memory limit to 512Mi (kubectl set resources / patch), rolled out and verified the pod Running 1/1.',
  },
  init() {
    return {
      user: 'sre',
      host: 'bastion-eks',
      home: '/home/sre',
      cwd: '/home/sre',
      fs: buildFs({
        '/home/sre': { dir: true, o: 'sre' },
        '/home/sre/notes.md': {
          c: '# orders-api\n- namespace: prod, deployment: orders-api\n- warms a product-catalog cache on boot (memory heavy)\n- cache is sharded by replica count (CACHE_SHARDS=replicas)\n- requests: 128Mi, limits: 256Mi  <-- set in 2023, never revisited',
          o: 'sre',
        },
      }),
      procs: [
        { pid: 1, user: 'root', cpu: 0, mem: 0.1, cmd: '/sbin/init' },
        { pid: 2001, user: 'sre', cpu: 0, mem: 0.1, cmd: '-bash', tty: 'pts/0' },
      ],
      s: { replicas: 1, limitMi: 256, fixed: false, fixKind: null, gen: 0 },
    };
  },
  metrics(state) {
    const f = state.s.fixed;
    return {
      errorRate: f ? 0.4 : state.s.replicas === 0 ? 100 : 41.8,
      p99: f ? 180 : 8200,
      cpu: f ? 44 : 78,
      ram: f ? 58 : 96,
      disk: 41,
    };
  },
  handle(ctx) {
    const { cmd, s } = ctx;
    if (cmd !== 'kubectl') return undefined;
    const k = parseKube(ctx.args);
    const ns = k.ns;
    switch (k.sub) {
      case 'get': {
        const res = (k.pos[0] || '')
          .replace(/^(po|pods?)$/, 'pods')
          .replace(/^(deploy|deployments?)$/, 'deploy');
        if (res.startsWith('pods') || res.startsWith('pod/')) {
          const wide = k.output === 'wide';
          let list = k.all
            ? [
                ...podsFor(s, 'prod').map((p) => ({ ...p, ns: 'prod' })),
                ...SYSTEM_PODS.map((p) => ({ ...p, ns: 'kube-system' })),
              ]
            : podsFor(s, ns).map((p) => ({ ...p, ns }));
          const target = k.pos[1] || (res.includes('/') ? res.split('/')[1] : null);
          if (target) list = list.filter((p) => p.name === target);
          if (!list.length) {
            if (target)
              return ctx.fail('Error from server (NotFound): pods "' + target + '" not found');
            return ctx.fail('No resources found in ' + ns + ' namespace.');
          }
          const head = [
            ...(k.all ? ['NAMESPACE'] : []),
            'NAME',
            'READY',
            'STATUS',
            'RESTARTS',
            'AGE',
            ...(wide ? ['IP', 'NODE'] : []),
          ];
          const rows = list.map((p) => [
            ...(k.all ? [p.ns] : []),
            p.name,
            p.ready,
            p.status,
            p.restarts,
            p.age,
            ...(wide ? [p.ip || '10.244.0.9', p.node || 'ip-10-0-1-18.ec2.internal'] : []),
          ]);
          verifyIfHealthy(ctx);
          return ctx.ok(ctx.table([head, ...rows], 3));
        }
        if (res === 'deploy' || res.startsWith('deploy/')) {
          const target = k.pos[1] || (res.includes('/') ? res.split('/')[1] : null);
          if (target && target !== 'orders-api')
            return ctx.fail(
              'Error from server (NotFound): deployments.apps "' + target + '" not found'
            );
          if (target && (k.output === 'yaml' || k.output === 'json')) {
            ctx.mark('isolate');
            return ctx.ok(deployYaml(s));
          }
          return ctx.ok(deployTable(ctx, s));
        }
        if (res === 'events' || res === 'ev') {
          ctx.mark('diagnose');
          const pod = ordersPods(s)[0];
          if (s.fixed)
            return ctx.ok(
              ctx.table(
                [
                  ['LAST SEEN', 'TYPE', 'REASON', 'OBJECT', 'MESSAGE'],
                  [
                    '18s',
                    'Normal',
                    'Scheduled',
                    'pod/' + (pod ? pod.name : 'orders-api'),
                    'Successfully assigned prod/' +
                      (pod ? pod.name : 'orders-api') +
                      ' to ip-10-0-3-41',
                  ],
                  [
                    '17s',
                    'Normal',
                    'Started',
                    'pod/' + (pod ? pod.name : 'orders-api'),
                    'Started container orders-api',
                  ],
                ],
                3
              )
            );
          return ctx.ok(
            ctx.table(
              [
                ['LAST SEEN', 'TYPE', 'REASON', 'OBJECT', 'MESSAGE'],
                [
                  '3m',
                  'Warning',
                  'OOMKilling',
                  'node/ip-10-0-3-41',
                  'Memory cgroup out of memory: Killed process 28411 (java) total-vm:3811204kB, anon-rss:262012kB',
                ],
                [
                  '2m',
                  'Warning',
                  'BackOff',
                  'pod/' + (pod ? pod.name : 'orders-api'),
                  'Back-off restarting failed container orders-api',
                ],
              ],
              3
            )
          );
        }
        if (res === 'nodes')
          return ctx.ok(
            ctx.table(
              [
                ['NAME', 'STATUS', 'ROLES', 'AGE', 'VERSION'],
                ['ip-10-0-1-18.ec2.internal', 'Ready', '<none>', '41d', 'v1.29.3'],
                ['ip-10-0-2-77.ec2.internal', 'Ready', '<none>', '41d', 'v1.29.3'],
                ['ip-10-0-3-41.ec2.internal', 'Ready', '<none>', '41d', 'v1.29.3'],
              ],
              3
            )
          );
        if (res === 'ns' || res === 'namespaces')
          return ctx.ok(
            ctx.table(
              [
                ['NAME', 'STATUS', 'AGE'],
                ['default', 'Active', '41d'],
                ['kube-system', 'Active', '41d'],
                ['prod', 'Active', '41d'],
              ],
              3
            )
          );
        if (!res)
          return ctx.fail(
            'You must specify the type of resource to get. Use "kubectl api-resources" for a complete list of supported resources.'
          );
        return ctx.fail('error: the server doesn\'t have a resource type "' + res + '"');
      }
      case 'describe': {
        const kind = (k.pos[0] || '')
          .replace(/^(po|pods?)$/, 'pod')
          .replace(/^(deploy|deployments?)$/, 'deployment');
        let ref = k.pos[1];
        let type = kind;
        if (kind.includes('/')) {
          [type, ref] = kind.split('/');
          type = type
            .replace(/^(po|pods?)$/, 'pod')
            .replace(/^(deploy|deployments?)(\.apps)?$/, 'deployment');
        }
        if (type === 'pod') {
          const pod = findOrdersPod(ctx, ref);
          if (!pod) {
            if (ref && OTHER_PODS.some((p) => p.name.startsWith(ref)))
              return ctx.ok(
                'Name:  ' + ref + '\nStatus:  Running\nRestart Count:  0\nEvents:  <none>'
              );
            return ctx.fail('Error from server (NotFound): pods "' + (ref || '') + '" not found');
          }
          ctx.mark('diagnose');
          verifyIfHealthy(ctx);
          const lines = [
            'Name:             ' + pod.name,
            'Namespace:        prod',
            'Node:             ' + pod.node + '/10.0.3.41',
            'Status:           Running',
            'IP:               ' + pod.ip,
            'Controlled By:    ReplicaSet/' + pod.name.replace(/-[a-z0-9]+$/, ''),
            'Containers:',
            '  orders-api:',
            '    Image:          registry.internal/orders-api:3.8.2',
          ];
          if (pod.crash) {
            lines.push(
              '    State:          Waiting',
              '      Reason:       CrashLoopBackOff',
              '    Last State:     Terminated',
              '      Reason:       OOMKilled',
              '      Exit Code:    137',
              '      Started:      Fri, 14 Mar 2025 10:05:11 +0000',
              '      Finished:     Fri, 14 Mar 2025 10:05:42 +0000',
              '    Ready:          False',
              '    Restart Count:  ' + pod.restarts.split(' ')[0]
            );
          } else {
            lines.push(
              '    State:          Running',
              '      Started:      Fri, 14 Mar 2025 10:07:20 +0000',
              '    Ready:          True',
              '    Restart Count:  0'
            );
          }
          lines.push(
            '    Limits:',
            '      cpu:     500m',
            '      memory:  ' + s.limitMi + 'Mi',
            '    Requests:',
            '      cpu:      250m',
            '      memory:   128Mi',
            'Events:',
            '  Type     Reason     Age                 From               Message',
            '  ----     ------     ----                ----               -------',
            '  Normal   Scheduled  ' +
              pod.age +
              '                default-scheduler  Successfully assigned prod/' +
              pod.name +
              ' to ' +
              pod.node.split('.')[0]
          );
          if (pod.crash)
            lines.push(
              '  Warning  BackOff    2m (x214 over 51m)  kubelet            Back-off restarting failed container orders-api in pod ' +
                pod.name
            );
          return ctx.ok(lines.join('\n'));
        }
        if (type === 'deployment') {
          if (ref !== 'orders-api')
            return ctx.fail(
              'Error from server (NotFound): deployments.apps "' + (ref || '') + '" not found'
            );
          ctx.mark('isolate');
          const up = s.fixed ? s.replicas : 0;
          return ctx.ok(
            [
              'Name:                   orders-api',
              'Namespace:              prod',
              'Replicas:               ' +
                s.replicas +
                ' desired | ' +
                s.replicas +
                ' updated | ' +
                s.replicas +
                ' total | ' +
                up +
                ' available | ' +
                (s.replicas - up) +
                ' unavailable',
              'StrategyType:           RollingUpdate',
              'Pod Template:',
              '  Containers:',
              '   orders-api:',
              '    Image:      registry.internal/orders-api:3.8.2',
              '    Port:       8080/TCP',
              '    Limits:',
              '      cpu:     500m',
              '      memory:  ' + s.limitMi + 'Mi',
              '    Requests:',
              '      cpu:     250m',
              '      memory:  128Mi',
              'Conditions:',
              '  Available      ' +
                (s.fixed ? 'True' : 'False') +
                '   ' +
                (s.fixed ? 'MinimumReplicasAvailable' : 'MinimumReplicasUnavailable'),
            ].join('\n')
          );
        }
        return ctx.fail('error: you must specify the type of resource to describe');
      }
      case 'logs': {
        const ref = k.pos[0];
        const pod = findOrdersPod(ctx, ref);
        if (!pod)
          return ctx.fail('Error from server (NotFound): pods "' + (ref || '') + '" not found');
        const prev = k.bool.has('--previous');
        if (!pod.crash) {
          verifyIfHealthy(ctx);
          if (prev)
            return ctx.fail(
              'Error from server (BadRequest): previous terminated container "orders-api" in pod "' +
                pod.name +
                '" not found'
            );
          return ctx.ok(
            '2025-03-14T10:07:20Z INFO  orders-api 3.8.2 starting\n2025-03-14T10:07:24Z INFO  catalog cache warmed (1.2M SKUs, 301MiB)\n2025-03-14T10:07:25Z INFO  listening on :8080'
          );
        }
        if (!prev)
          return ctx.fail(
            'Error from server (BadRequest): container "orders-api" in pod "' +
              pod.name +
              '" is waiting to start: CrashLoopBackOff\n(hint: the failing container already exited — look at the previous instance)'
          );
        ctx.mark('diagnose');
        return ctx.ok(
          [
            '2025-03-14T10:05:11Z INFO  orders-api 3.8.2 starting (heap max=auto)',
            '2025-03-14T10:05:14Z INFO  warming product-catalog cache (1.2M SKUs)',
            '2025-03-14T10:05:31Z WARN  RSS 231MiB / cgroup limit 256MiB',
            '2025-03-14T10:05:39Z WARN  RSS 252MiB / cgroup limit 256MiB',
            '2025-03-14T10:05:42Z WARN  GC overhead limit approaching, cache 83% loaded',
            'Killed',
          ].join('\n')
        );
      }
      case 'top': {
        ctx.mark('diagnose');
        ctx.mark('isolate');
        verifyIfHealthy(ctx);
        const rows = ordersPods(s).map((p) => [
          p.name,
          s.fixed ? '212m' : '412m',
          s.fixed ? '301Mi' : '255Mi',
        ]);
        return ctx.ok(
          ctx.table(
            [
              ['NAME', 'CPU(cores)', 'MEMORY(bytes)'],
              ...rows,
              ['cart-api-5f6c8d9b7-jq4lz', '38m', '141Mi'],
              ['payments-api-69d7b8c4f-8xk2p', '77m', '212Mi'],
            ],
            3
          )
        );
      }
      case 'scale': {
        const target = k.pos.join(' ');
        const m = target.match(/(?:deploy|deployment|deployment\.apps)[\s/]+([\w-]+)/);
        const name = m ? m[1] : null;
        const n = Number(k.f['--replicas']);
        if (!name) return ctx.fail('error: required resource not specified');
        if (name !== 'orders-api')
          return ctx.fail(
            'Error from server (NotFound): deployments.apps "' + name + '" not found'
          );
        if (!Number.isFinite(n)) return ctx.fail('error: required flag(s) "replicas" not set');
        const was = s.replicas;
        s.replicas = n;
        s.gen += 1;
        if (n >= 3 && !s.fixed) {
          s.fixed = true;
          s.fixKind = 'scale';
          ctx.mark('fix');
          ctx.penalize(
            60,
            'band-aid: scaling spreads the cache but leaves a 256Mi limit — raise the limit for a real fix',
            { rankCap: 'A' }
          );
        } else if (n === 0) s.fixed = false;
        return ctx.ok(
          'deployment.apps/orders-api ' + (was === n ? 'scaled (no change)' : 'scaled')
        );
      }
      case 'patch': {
        const kind = k.pos.join(' ');
        if (!/orders-api/.test(kind))
          return ctx.fail(
            'Error from server (NotFound): deployments.apps "' + (k.pos[1] || '') + '" not found'
          );
        const raw = k.f['--patch'];
        if (!raw)
          return ctx.fail(
            'error: must specify --patch or --patch-file containing the contents of the patch'
          );
        let parsed;
        try {
          parsed = JSON.parse(raw);
        } catch {
          return ctx.fail(
            'error: unable to parse "' +
              raw +
              '": invalid JSON patch (hint: quote it with single quotes)'
          );
        }
        const lim = findLimit(parsed);
        if (!lim) return ctx.ok('deployment.apps/orders-api patched (no change)');
        const mi = memMi(lim);
        if (mi === null)
          return ctx.fail(
            'The Deployment "orders-api" is invalid: spec.template.spec.containers[0].resources.limits[memory]: Invalid value: "' +
              lim +
              '": quantities must match the regular expression'
          );
        if (mi === s.limitMi) return ctx.ok('deployment.apps/orders-api patched (no change)');
        applyLimit(ctx, mi);
        return ctx.ok('deployment.apps/orders-api patched');
      }
      case 'set': {
        if (k.pos[0] !== 'resources')
          return ctx.fail(
            'error: unknown set subcommand "' +
              (k.pos[0] || '') +
              '" (only "resources" is simulated)'
          );
        if (!k.pos.join(' ').includes('orders-api'))
          return ctx.fail('error: no resources found for that selector');
        const spec = [...ctx.args, ...Object.values(k.f)].join(' ');
        const m =
          spec.match(/limits(?:=|\s+)(?:[\w,=]*?)memory=([\w.]+)/) || spec.match(/memory=([\w.]+)/);
        if (!m) return ctx.fail('error: you must specify a --limits or --requests value');
        const mi = memMi(m[1]);
        if (mi === null) return ctx.fail('error: invalid quantity "' + m[1] + '"');
        applyLimit(ctx, mi);
        return ctx.ok('deployment.apps/orders-api resource requirements updated');
      }
      case 'rollout': {
        const verb = k.pos[0];
        const target = k.pos.slice(1).join(' ');
        if (!/orders-api/.test(target)) return ctx.fail('error: required resource not specified');
        if (verb === 'status') {
          if (s.fixed) {
            verifyIfHealthy(ctx);
            return ctx.ok('deployment "orders-api" successfully rolled out');
          }
          ctx.mark('diagnose');
          return ctx.ok(
            'Waiting for deployment "orders-api" rollout to finish: 0 of ' +
              s.replicas +
              ' updated replicas are available...'
          );
        }
        if (verb === 'restart') {
          s.gen += 1;
          return ctx.ok(
            'deployment.apps/orders-api restarted\n(note: same 256Mi limit — the new pods will be killed again)'
          );
        }
        if (verb === 'undo')
          return ctx.ok(
            'deployment.apps/orders-api rolled back\n(previous revision had the same resource limits)'
          );
        return ctx.ok('deployment.apps/orders-api');
      }
      case 'delete': {
        const ref = k.pos[1] || (k.pos[0] || '').split('/')[1];
        const pod = findOrdersPod(ctx, ref);
        if (!pod)
          return ctx.fail('Error from server (NotFound): pods "' + (ref || '') + '" not found');
        if (!s.fixed) s.gen += 1;
        return ctx.ok(
          'pod "' +
            pod.name +
            '" deleted\n(a replacement is scheduled — it will hit the same limit)'
        );
      }
      case 'edit':
        return ctx.fail(
          'kubectl edit needs an interactive $EDITOR, which the war-room sandbox does not have.\nUse: kubectl set resources … or kubectl patch …'
        );
      case 'config':
        return ctx.ok(
          k.pos[0] === 'current-context'
            ? 'prod-use1'
            : 'CURRENT   NAME        CLUSTER     NAMESPACE\n*         prod-use1   prod-use1   prod'
        );
      case 'version':
        return ctx.ok('Client Version: v1.29.3\nServer Version: v1.29.3-eks-adc7111');
      case 'exec':
        return ctx.fail(
          'error: unable to upgrade connection: container not found ("orders-api") — the container is not running'
        );
      default:
        return ctx.fail(
          'kubectl controls the Kubernetes cluster manager.\nSimulated here: get, describe, logs (--previous), top, scale, patch, set resources, rollout, delete, config.'
        );
    }
  },
};
