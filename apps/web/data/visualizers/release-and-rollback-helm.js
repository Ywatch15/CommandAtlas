export const releaseAndRollbackHelm = {
  engine: 'state-map',
  slug: 'release-and-rollback-helm',
  title: 'Release and Roll Back With Helm',
  subtitle:
    'Track Helm release revisions across dry-run install, atomic upgrade, and history-verified rollback.',
  category: 'devops-utilities',
  states: [
    { id: 'repo', label: 'Chart Index', sublabel: 'helm repo updated' },
    { id: 'rev1', label: 'Revision 1', sublabel: 'deployed (baseline)' },
    { id: 'rev2', label: 'Revision 2', sublabel: 'upgraded values' },
    { id: 'rev3', label: 'Revision 3', sublabel: 'rolled back to rev 1' },
  ],
  transitions: [
    {
      id: 'helm-install-dry',
      fromState: 'repo',
      toState: 'rev1',
      reversible: true,
      label: 'Dry-Run & Install Initial Release',
      sublabel: 'helm install --dry-run -> --wait',
      risk: 'caution',
      command:
        'helm install my-redis bitnami/redis -n apps --create-namespace --dry-run --debug | head -n 25 && helm install my-redis bitnami/redis -n apps --create-namespace --wait',
      output:
        'NAME: my-redis\nLAST DEPLOYED: Sun Dec  6 22:40:12 2026\nNAMESPACE: apps\nSTATUS: deployed\nREVISION: 1',
      explanation:
        'Renders full Kubernetes YAML locally (`--dry-run --debug`) without touching the cluster, then installs Revision 1 into namespace `apps` and waits (`--wait`) until resources are Ready.',
      whatToLookFor:
        'Check `STATUS: deployed` and `REVISION: 1` via `helm list -n apps`; review `USER-SUPPLIED VALUES` in `--dry-run --debug` to verify your overrides actually took effect.',
    },
    {
      id: 'helm-upgrade-atomic',
      fromState: 'rev1',
      toState: 'rev2',
      reversible: true,
      label: 'Upgrade With Automatic Failure Rollback',
      sublabel: 'helm upgrade --atomic',
      risk: 'caution',
      command:
        'helm upgrade my-redis bitnami/redis -n apps -f values-prod.yaml --atomic --timeout 3m',
      output:
        'Release "my-redis" has been upgraded. Happy Helming!\nNAME: my-redis\nNAMESPACE: apps\nSTATUS: deployed\nREVISION: 2',
      explanation:
        'Applies version-controlled `-f values-prod.yaml` overrides and automatically rolls back if upgraded pods fail readiness within 3 minutes (`--atomic` in Helm v3; `--rollback-on-failure` in Helm v4).',
      whatToLookFor:
        'Verify `REVISION` increments cleanly (`2`) and run `helm get values my-redis -n apps` to confirm active overrides match your Git file (avoid `--atomic` on stateful CRDs that do not support downgrade).',
    },
    {
      id: 'helm-rollback-rev',
      fromState: 'rev2',
      toState: 'rev3',
      reversible: true,
      label: 'Audit History & Roll Back Explicitly',
      sublabel: 'helm history && helm rollback 1',
      risk: 'caution',
      command: 'helm history my-redis -n apps && helm rollback my-redis 1 -n apps --wait',
      output:
        'REVISION  UPDATED                   STATUS      CHART         APP VERSION  DESCRIPTION\n1         Sun Dec  6 22:40:12 2026  superseded  redis-20.1.0  7.4.0        Install complete\n2         Sun Dec  6 22:44:05 2026  deployed    redis-20.1.0  7.4.0        Upgrade complete\nRollback was a success! Happy Helming!',
      explanation:
        'Audits every past revision and its chart/app version in `helm history` before reverting explicitly to Revision `1` (Helm records the rollback itself as Revision `3`).',
      whatToLookFor:
        'Confirm `helm history my-redis -n apps` shows Revision `3` with `STATUS: deployed` and `DESCRIPTION: Rollback to 1`, and verify pods are `1/1 Running`.',
    },
  ],
};
