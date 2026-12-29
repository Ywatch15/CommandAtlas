import { buildIncidentScenario } from './factory.js';

export const CONTAINER_SCENARIOS = [
  buildIncidentScenario({
    id: 'k8s-crashloop-env',
    number: 7,
    title: 'Billing Pod in CrashLoopBackOff',
    tagline: 'Deploy v3.2 pushed without DATABASE_URL. Pods exit immediately with status 1.',
    severity: 'SEV-1',
    difficulty: 'Warm-up',
    host: 'k8s-ops-01',
    tags: ['kubectl-get', 'kubectl-logs', 'kubectl-describe', 'kubectl-rollout'],
    supports: ['kubectl', 'grep', 'cat'],
    intro: [
      '!!🚨 PAGE  SEV-1  billing-api in prod → CrashLoopBackOff',
      'Checkout retries are piling up. All 3 new replicas terminate 2s after start.',
      'Objective: diagnose → isolate → fix → verify.',
    ],
    objectives: {
      diagnose: 'List failing pods in the prod namespace.',
      isolate: 'Read previous crash logs to reveal the missing environment variable.',
      fix: 'Roll back the bad deployment revision with kubectl rollout undo.',
      verify: 'Confirm billing-api pods reach Running (1/1 Ready).',
    },
    hints: [
      'Check pod state first: `kubectl get pods -n prod` (or `kubectl get po -n prod`).',
      'Logs from a crashed container require `--previous`: `kubectl logs -n prod billing-api-7d4b9 --previous`.',
      'Run `kubectl rollout undo deploy/billing-api -n prod`, then verify with `kubectl rollout status deploy/billing-api -n prod`.',
    ],
    links: {
      errors: [{ slug: 'err-k8s-crashloopbackoff', label: 'K8s: CrashLoopBackOff' }],
      commands: [
        { slug: 'kubectl-get', label: 'kubectl get' },
        { slug: 'kubectl-logs', label: 'kubectl logs' },
        { slug: 'kubectl-rollout', label: 'kubectl rollout' },
      ],
    },
    palette: {
      commands: [
        'kubectl get pods -n prod',
        'kubectl logs -n prod billing-api-7d4b9 --previous',
        'kubectl describe pod billing-api-7d4b9 -n prod',
        'kubectl rollout undo deploy/billing-api -n prod',
        'kubectl rollout status deploy/billing-api -n prod',
      ],
    },
    postmortem: {
      rootCause:
        'Release v3.2 removed the DATABASE_URL secretKeyRef from the billing-api manifest, triggering immediate exit code 1.',
      fix: 'Isolated the fatal log via `kubectl logs --previous`, rolled back with `kubectl rollout undo`, and confirmed all replicas Ready.',
    },
    fs: {
      '/home/sre/runbook.md':
        '# billing-api\nNamespace: prod\nRollback: kubectl rollout undo deploy/billing-api -n prod',
    },
    handlers: [
      {
        stage: 'diagnose',
        match: ['kubectl get pods'],
        out: 'NAME                  READY   STATUS             RESTARTS   AGE\nbilling-api-7d4b9     0/1     CrashLoopBackOff   6          5m\npayments-web-81c2a    1/1     Running            0          4d',
        afterFixOut:
          'NAME                  READY   STATUS    RESTARTS   AGE\nbilling-api-6a1f2     1/1     Running   0          12s\npayments-web-81c2a    1/1     Running   0          4d',
      },
      {
        stage: 'isolate',
        match: ['kubectl logs', 'kubectl describe'],
        out: 'FATAL: missing required env var DATABASE_URL (ConfigMap/Secret ref absent)\nprocess exiting with code 1',
        afterFixOut: 'INFO: connected to postgres://db-prod:5432/billing\nINFO: listening on :8080',
      },
      {
        stage: 'fix',
        match: ['kubectl rollout undo', 'kubectl set env'],
        out: 'deployment.apps/billing-api rolled back',
      },
      {
        stage: 'verify',
        match: ['kubectl rollout status', 'curl'],
        beforeFixOut:
          'Waiting for deployment "billing-api" rollout to finish: 0 of 1 updated replicas are available...',
        afterFixOut: 'deployment "billing-api" successfully rolled out\nHTTP/1.1 200 OK',
      },
    ],
  }),
  buildIncidentScenario({
    id: 'k8s-imagepullbackoff',
    number: 8,
    title: 'ImagePullBackOff on Private Registry',
    tagline: 'New worker pods cannot pull ghcr.io/acme/worker:v4.1 due to missing pull secret.',
    severity: 'SEV-2',
    difficulty: 'Standard',
    host: 'k8s-ops-01',
    tags: ['kubectl-describe', 'kubectl-get', 'kubectl-apply', 'kubectl-rollout'],
    supports: ['kubectl', 'cat', 'grep'],
    intro: [
      '!!🚨 PAGE  SEV-2  worker-pool stuck in ImagePullBackOff',
      'Image pull failed with 401 Unauthorized against the private registry.',
      'Objective: diagnose → isolate → fix → verify.',
    ],
    objectives: {
      diagnose: 'Inspect pod status in namespace jobs.',
      isolate: 'Describe the pod to confirm missing imagePullSecrets.',
      fix: 'Patch the deployment with the regcred pull secret (or apply fixed manifest).',
      verify: 'Confirm rollout completes with Ready replicas.',
    },
    hints: [
      'Run `kubectl get pods -n jobs`.',
      'Run `kubectl describe pod worker-pool-9c2f1 -n jobs` to inspect Events.',
      'Run `kubectl patch deploy worker-pool -n jobs -p ...` or `kubectl apply -f /home/sre/worker-fixed.yaml`, then check `kubectl rollout status deploy/worker-pool -n jobs`.',
    ],
    links: {
      errors: [{ slug: 'err-k8s-imagepullbackoff', label: 'K8s: ImagePullBackOff' }],
      commands: [
        { slug: 'kubectl-describe', label: 'kubectl describe' },
        { slug: 'kubectl-apply', label: 'kubectl apply' },
        { slug: 'kubectl-rollout', label: 'kubectl rollout' },
      ],
    },
    palette: {
      commands: [
        'kubectl get pods -n jobs',
        'kubectl describe pod worker-pool-9c2f1 -n jobs',
        'kubectl get secrets -n jobs',
        'kubectl apply -f /home/sre/worker-fixed.yaml',
        'kubectl rollout status deploy/worker-pool -n jobs',
      ],
    },
    postmortem: {
      rootCause:
        'The deployment template omitted `imagePullSecrets: [{ name: regcred }]`, causing 401 pulls.',
      fix: 'Verified the 401 event with `kubectl describe`, applied the manifest referencing `regcred`, and confirmed healthy rollout.',
    },
    fs: {
      '/home/sre/worker-fixed.yaml':
        'apiVersion: apps/v1\nkind: Deployment\nmetadata:\n  name: worker-pool\n  namespace: jobs\nspec:\n  template:\n    spec:\n      imagePullSecrets:\n        - name: regcred\n      containers:\n        - name: worker\n          image: ghcr.io/acme/worker:v4.1',
    },
    handlers: [
      {
        stage: 'diagnose',
        match: ['kubectl get pods'],
        out: 'NAME                READY   STATUS             RESTARTS   AGE\nworker-pool-9c2f1   0/1     ImagePullBackOff   0          7m',
        afterFixOut:
          'NAME                READY   STATUS    RESTARTS   AGE\nworker-pool-5a8d0   1/1     Running   0          15s',
      },
      {
        stage: 'isolate',
        match: ['kubectl describe', 'kubectl get secrets'],
        out: 'Events:\n  Warning  Failed  2m  kubelet  Failed to pull image "ghcr.io/acme/worker:v4.1": 401 Unauthorized (no imagePullSecrets attached)\nExisting secrets: regcred (kubernetes.io/dockerconfigjson)',
        afterFixOut:
          'Events:\n  Normal  Pulled   12s  kubelet  Successfully pulled image "ghcr.io/acme/worker:v4.1"',
      },
      {
        stage: 'fix',
        match: ['kubectl apply', 'kubectl patch', 'kubectl rollout undo'],
        out: 'deployment.apps/worker-pool configured',
      },
      {
        stage: 'verify',
        match: ['kubectl rollout status'],
        beforeFixOut: 'error: deployment "worker-pool" exceeded its progress deadline',
        afterFixOut: 'deployment "worker-pool" successfully rolled out',
      },
    ],
  }),
  buildIncidentScenario({
    id: 'k8s-pending-taint',
    number: 9,
    title: 'Pods Stuck Pending on Tainted Nodes',
    tagline: 'Scheduler cannot place search-indexer replicas after GPU node maintenance.',
    severity: 'SEV-2',
    difficulty: 'Standard',
    host: 'k8s-ops-01',
    tags: ['kubectl-describe', 'kubectl-taint', 'kubectl-get'],
    supports: ['kubectl', 'grep'],
    intro: [
      '!!🚨 PAGE  SEV-2  search-indexer stuck in Pending for 18m',
      'No new indexing pods can schedule across the worker pool.',
      'Objective: diagnose → isolate → fix → verify.',
    ],
    objectives: {
      diagnose: 'List Pending pods in namespace search.',
      isolate: 'Describe the pod to inspect FailedScheduling taint/CPU messages.',
      fix: 'Remove the stale maintenance taint or scale/uncordon the node.',
      verify: 'Confirm search-indexer transitions to Running.',
    },
    hints: [
      'Run `kubectl get pods -n search`.',
      'Run `kubectl describe pod search-indexer-0 -n search`.',
      'Run `kubectl taint nodes worker-02 maintenance=true:NoSchedule-` then check `kubectl get pods -n search`.',
    ],
    links: {
      errors: [{ slug: 'err-k8s-failed-scheduling-insufficient', label: 'K8s: FailedScheduling' }],
      commands: [
        { slug: 'kubectl-describe', label: 'kubectl describe' },
        { slug: 'kubectl-taint', label: 'kubectl taint' },
        { slug: 'kubectl-get', label: 'kubectl get' },
      ],
    },
    palette: {
      commands: [
        'kubectl get pods -n search',
        'kubectl describe pod search-indexer-0 -n search',
        'kubectl get nodes',
        'kubectl taint nodes worker-02 maintenance=true:NoSchedule-',
        'kubectl rollout status statefulset/search-indexer -n search',
      ],
    },
    postmortem: {
      rootCause:
        'Node worker-02 retained `maintenance=true:NoSchedule` after patching finished, leaving insufficient untainted capacity.',
      fix: 'Removed the stale taint and verified the pod scheduled and became Ready.',
    },
    handlers: [
      {
        stage: 'diagnose',
        match: ['kubectl get pods'],
        out: 'NAME               READY   STATUS    RESTARTS   AGE\nsearch-indexer-0   0/1     Pending   0          18m',
        afterFixOut:
          'NAME               READY   STATUS    RESTARTS   AGE\nsearch-indexer-0   1/1     Running   0          20s',
      },
      {
        stage: 'isolate',
        match: ['kubectl describe', 'kubectl get nodes'],
        out: 'Warning  FailedScheduling  1m  default-scheduler  0/2 nodes are available: 1 Insufficient cpu, 1 node(s) had untolerated taint {maintenance: true}.',
        afterFixOut: 'worker-02   Ready   <none>   42d   v1.30.2 (untainted)',
      },
      {
        stage: 'fix',
        match: ['kubectl taint', 'kubectl uncordon'],
        out: 'node/worker-02 untainted',
      },
      {
        stage: 'verify',
        match: ['kubectl rollout status', 'kubectl get pods -n search'],
        beforeFixOut: 'Waiting for 1 pods to be ready...',
        afterFixOut: 'statefulset rolling update complete 1 pods at revision search-indexer-7b4c9!',
      },
    ],
  }),
  buildIncidentScenario({
    id: 'docker-sock-permission',
    number: 10,
    title: 'Docker Socket Permission Denied',
    tagline: 'CI deploy user cannot reach /var/run/docker.sock after runner rebuild.',
    severity: 'SEV-2',
    difficulty: 'Warm-up',
    host: 'ci-runner-04',
    tags: ['docker-ps', 'ls', 'chmod', 'id'],
    supports: ['docker', 'ls', 'id', 'sudo', 'usermod', 'chown'],
    intro: [
      '!!🚨 PAGE  SEV-2  ci-runner-04 builds failing: permission denied on docker.sock',
      'Every container build step aborts immediately before pulling layers.',
      'Objective: diagnose → isolate → fix → verify.',
    ],
    objectives: {
      diagnose: 'Reproduce the error with `docker ps`.',
      isolate: 'Inspect ownership and group permissions of `/var/run/docker.sock`.',
      fix: 'Add the deploy user to the `docker` group via `sudo usermod -aG docker sre` (or fix group ownership).',
      verify: 'Confirm `docker ps` succeeds without sudo.',
    },
    hints: [
      'Run `docker ps` to see the exact daemon socket error.',
      'Run `ls -la /var/run/docker.sock` and `id` to compare group membership.',
      'Run `sudo usermod -aG docker sre` and re-run `docker ps`.',
    ],
    links: {
      errors: [
        {
          slug: 'err-docker-permission-denied-sock',
          label: 'Docker: permission denied docker.sock',
        },
      ],
      commands: [
        { slug: 'docker-ps', label: 'docker ps' },
        { slug: 'ls', label: 'ls' },
        { slug: 'chown', label: 'chown' },
      ],
    },
    palette: {
      commands: [
        'docker ps',
        'ls -la /var/run/docker.sock',
        'id',
        'sudo usermod -aG docker sre',
        'docker info',
      ],
    },
    postmortem: {
      rootCause:
        'After rebuilding ci-runner-04, the `sre` runner account was not added back to the `docker` group owning `/var/run/docker.sock`.',
      fix: 'Added `sre` to the `docker` group (preserving 0660 permissions instead of insecure 0666) and verified `docker ps`.',
    },
    handlers: [
      {
        stage: 'diagnose',
        match: ['docker ps'],
        fail: true,
        out: 'permission denied while trying to connect to the Docker daemon socket at unix:///var/run/docker.sock',
        afterFixOut:
          'CONTAINER ID   IMAGE          STATUS        NAMES\na1b2c3d4e5f6   runner:2.1     Up 3 hours    build-agent',
      },
      {
        stage: 'isolate',
        match: ['ls -la /var/run/docker.sock', 'ls -l /var/run/docker.sock', 'id'],
        out: 'srw-rw---- 1 root docker 0 Mar 14 09:00 /var/run/docker.sock\nuid=1000(sre) gid=1000(sre) groups=1000(sre)',
        afterFixOut: 'uid=1000(sre) gid=1000(sre) groups=1000(sre),999(docker)',
      },
      {
        stage: 'fix',
        match: ['usermod -ag docker', 'chgrp docker', 'chown root:docker'],
        out: 'Added user sre to group docker.',
      },
      {
        stage: 'verify',
        match: ['docker info', 'docker ps'],
        beforeFixOut: 'permission denied while trying to connect to the Docker daemon socket',
        afterFixOut: 'Server Version: 27.3.1 — Containers Running: 1',
      },
    ],
  }),
  buildIncidentScenario({
    id: 'docker-rate-limit-429',
    number: 11,
    title: 'Docker Hub 429 Rate Limit Outage',
    tagline: 'Anonymous NAT pulls hit Docker Hub 429 limit during autoscale.',
    severity: 'SEV-2',
    difficulty: 'Standard',
    host: 'deploy-box-02',
    tags: ['docker-pull', 'docker-login', 'docker-ps'],
    supports: ['docker', 'cat', 'grep'],
    intro: [
      '!!🚨 PAGE  SEV-2  deploy-box-02 image pulls failing with HTTP 429',
      'New workers fail with toomanyrequests: You have reached your pull rate limit.',
      'Objective: diagnose → isolate → fix → verify.',
    ],
    objectives: {
      diagnose: 'Trigger or inspect the failed `docker pull nginx:1.27`.',
      isolate: 'Check Docker config/auth status to confirm anonymous pulls.',
      fix: 'Authenticate with `docker login` (or mirror registry).',
      verify: 'Re-run `docker pull nginx:1.27` and confirm success.',
    },
    hints: [
      'Run `docker pull nginx:1.27` to reproduce the 429 error.',
      'Check `cat ~/.docker/config.json` to see if auths are empty.',
      'Run `docker login registry-mirror.internal` then verify `docker pull nginx:1.27`.',
    ],
    links: {
      errors: [{ slug: 'err-docker-pull-rate-limit', label: 'Docker: pull rate limit exceeded' }],
      commands: [
        { slug: 'docker-pull', label: 'docker pull' },
        { slug: 'docker-login', label: 'docker login' },
        { slug: 'docker-ps', label: 'docker ps' },
      ],
    },
    palette: {
      commands: [
        'docker pull nginx:1.27',
        'cat ~/.docker/config.json',
        'docker login registry-mirror.internal',
        'docker images',
      ],
    },
    postmortem: {
      rootCause:
        'Shared NAT egress exhausted Docker Hub anonymous pull quota (100 pulls / 6h) during autoscale.',
      fix: 'Authenticated against the internal pull-through mirror and verified image pull succeeded.',
    },
    fs: {
      '/home/sre/.docker/config.json': '{\n  "auths": {}\n}',
    },
    handlers: [
      {
        stage: 'diagnose',
        match: ['docker pull'],
        fail: true,
        out: 'Error response from daemon: toomanyrequests: You have reached your pull rate limit.',
        afterFixOut:
          '1.27: Pulling from library/nginx\nStatus: Downloaded newer image for nginx:1.27',
      },
      {
        stage: 'isolate',
        match: ['config.json'],
        out: '{\n  "auths": {}\n}  # Unauthenticated anonymous pulls sharing NAT IP',
        afterFixOut: '{\n  "auths": { "registry-mirror.internal": { "auth": "***" } }\n}',
      },
      {
        stage: 'fix',
        match: ['docker login'],
        out: 'Login Succeeded',
      },
      {
        stage: 'verify',
        match: ['docker images', 'docker pull'],
        beforeFixOut: 'toomanyrequests: You have reached your pull rate limit.',
        afterFixOut:
          'REPOSITORY   TAG    IMAGE ID       SIZE\nnginx        1.27   9f4c2a1b8e34   192MB',
      },
    ],
  }),
];
