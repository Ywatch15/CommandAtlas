---
slug: err-k8s-createcontainerconfigerror
title: "CreateContainerConfigError"
tool: kubectl
category: kubernetes
platforms: [any]
difficulty: beginner
signatures:
- "CreateContainerConfigError"
- "Error: couldn't find key <x> in Secret <x>/<x>"
- "Error: couldn't find key <x> in ConfigMap <x>/<x>"
alsoSeenAs:
- kubernetes pod stuck in createcontainerconfigerror
- pod fails to start missing secret or configmap
- createcontainerconfigerror missing secret
- kubernetes container config error before startup
commands: [kubectl-get, kubectl-describe, kubectl-create, kubectl-apply, kubectl-events]
relatedTasks: []
relatedErrors: [err-k8s-crashloopbackoff, err-k8s-failed-mount-volume, err-kubectl-not-found]
status: draft
---

## What it means
Kubelet could not assemble the container's startup configuration before launching the process. Almost always, the pod references a `Secret` or `ConfigMap` (or a specific key inside one) that does not exist in the pod's namespace.

## Likely causes
1. A `Secret` or `ConfigMap` referenced in `env` (`secretKeyRef` / `configMapKeyRef`) or `envFrom` does not exist in the same namespace as the pod.
2. There is a typo in the Secret name, ConfigMap name, or key name inside the Deployment spec.
3. The Secret or ConfigMap was created in `default` while the Deployment runs in another namespace (such as `production`).
4. The pod's `securityContext` specifies `runAsNonRoot: true`, but the image's default user is `root` (UID `0`) and no `runAsUser` is set.

## How to fix it

### 1. Read the exact missing resource from pod events
```bash
kubectl events --for pod/myapp-6d9f8c7b4-xk2pq -n production
```
> Prints the exact failure message at the bottom, such as `Error: secret "db-credentials" not found` or `couldn't find key DB_PASS in Secret production/db-credentials`.

### 2. Verify whether the Secret or ConfigMap exists in the right namespace
```bash
kubectl get secrets,configmaps -n production
```
> Lists all Secrets and ConfigMaps in `production` so you can check for typos or confirm it is missing.

### 3. Create the missing Secret or ConfigMap in the pod's namespace
```bash
kubectl create secret generic db-credentials --from-literal=DB_PASS='change-me' -n production
```
> Creates the missing Secret in `production`. Kubelet automatically retries and transitions the pod from `CreateContainerConfigError` to `Running` within seconds.

### 4. Or fix the mismatched key or optional flag in your manifest
```bash
kubectl describe secret db-credentials -n production
kubectl apply -f k8s/deployment.yaml
```
> `describe secret` prints the exact key names (without exposing secret values) so you can align `secretKeyRef.key` or add `optional: true` in your Deployment manifest.

## Platform notes
- **PowerShell and cmd:** Wrap `--from-literal` values containing special characters in single quotes in PowerShell (`'...'`) or double quotes in `cmd` (`"..."`). Prefer applying Secrets from files or a secret manager rather than command history.

## Prevent it
- Keep `ConfigMap` manifests in the same Helm chart or Kustomize directory as the Deployment so they are applied together in the same namespace.
- Mark non-critical environment overrides with `optional: true` on `configMapKeyRef` and `secretKeyRef`.

## See also
- [kubectl-events](/command/kubectl-events)
- [kubectl-describe](/command/kubectl-describe)
- [kubectl-get](/command/kubectl-get)
- [kubectl-create](/command/kubectl-create)
- [kubectl-apply](/command/kubectl-apply)
