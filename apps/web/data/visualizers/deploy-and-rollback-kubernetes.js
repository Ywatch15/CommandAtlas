export const deployAndRollbackKubernetes = {
  engine: 'state-map',
  slug: 'deploy-and-rollback-kubernetes',
  title: 'Deploy and Roll Back Kubernetes Releases',
  subtitle:
    'Track Deployment ReplicaSet swaps from dry-run apply through rollout verification and instant undo.',
  category: 'kubernetes',
  states: [
    { id: 'v1', label: 'Rev 1 (Healthy)', sublabel: 'RS v1: 3/3 Ready' },
    { id: 'rolling', label: 'Rolling Update', sublabel: 'v1 draining -> v2 starting' },
    { id: 'v2', label: 'Rev 2 (Live / Bad)', sublabel: 'RS v2 active or stalled' },
    { id: 'restored', label: 'Rev 3 (Rolled Back)', sublabel: 'RS v1 scaled back to 3/3' },
  ],
  transitions: [
    {
      id: 'dryrun-apply',
      fromState: 'v1',
      toState: 'rolling',
      reversible: true,
      label: 'Check Context, Dry-Run & Apply',
      sublabel: 'kubectl apply --dry-run=client',
      risk: 'caution',
      command:
        'kubectl config current-context && kubectl apply --dry-run=client -f k8s/deployment.yaml && kubectl apply -f k8s/deployment.yaml',
      output:
        'staging-eks\ndeployment.apps/myapp configured (dry run)\ndeployment.apps/myapp configured',
      explanation:
        'Prints the active cluster context so you never apply to the wrong environment, validates YAML/API schema client-side (`--dry-run=client`), and applies the Deployment.',
      whatToLookFor:
        'Double-check the very first line (`staging-eks` vs `prod-eks`) and verify `(dry run)` succeeds with zero schema warnings before running the live apply.',
    },
    {
      id: 'watch-rollout',
      fromState: 'rolling',
      toState: 'v2',
      reversible: true,
      label: 'Wait for Readiness & Rollout Status',
      sublabel: 'kubectl rollout status',
      risk: 'safe',
      command:
        'kubectl rollout status deployment/myapp --timeout=120s && kubectl get rs,pods -l app=myapp',
      output:
        'Waiting for deployment "myapp" rollout to finish: 1 out of 3 new replicas have been updated...\nerror: timed out waiting for the condition\nNAME               DESIRED   CURRENT   READY   AGE\nmyapp-7b4d9c8f1    3         3         3       4d   (old healthy v1)\nmyapp-9c2e5a1d4    1         1         0       2m   (new failing v2)',
      explanation:
        'Blocks until all new replicas pass readiness probes or exits non-zero on timeout, giving CI/CD and engineers a clear pass/fail gate.',
      whatToLookFor:
        'Notice Kubernetes kept 3/3 old `v1` pods serving traffic because the new `v2` pod stayed `0/1 READY`—inspect the failing `v2` pod or roll back immediately.',
    },
    {
      id: 'undo-rollout',
      fromState: 'v2',
      toState: 'restored',
      reversible: true,
      label: 'Roll Back to Previous Healthy Revision',
      sublabel: 'kubectl rollout undo',
      risk: 'destructive',
      command:
        'kubectl rollout history deployment/myapp && kubectl rollout undo deployment/myapp && kubectl rollout status deployment/myapp --timeout=120s',
      output:
        'REVISION  CHANGE-CAUSE\n1         Deploy myapp:v1.8.0\n2         Deploy myapp:v1.9.0\ndeployment.apps/myapp rolled back\ndeployment "myapp" successfully rolled out',
      explanation:
        'Inspects revision history first (pass `--to-revision=1` if skipping multiple bad deploys), scales the previous healthy ReplicaSet back up, and scales the broken ReplicaSet to `0`.',
      whatToLookFor:
        'Confirm `kubectl describe deployment myapp | grep Image:` shows the restored prior image tag (`v1.8.0`) and all pods show `1/1 Running`.',
      warning:
        'If your cluster uses GitOps (Argo CD / Flux), also revert the bad commit in Git—otherwise the next automatic sync will re-apply the broken manifest.',
    },
  ],
};
