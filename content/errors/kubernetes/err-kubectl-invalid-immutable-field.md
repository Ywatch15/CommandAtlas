---
slug: err-kubectl-invalid-immutable-field
title: "Error from server (Invalid): <x> \"<x>\" is invalid: <x>: field is immutable"
tool: kubectl
category: kubernetes
platforms: [any]
difficulty: intermediate
signatures:
- "Error from server (Invalid): <x> \"<x>\" is invalid: <x>: Invalid value: <x>: field is immutable"
- "spec.selector: Invalid value: <x>: field is immutable"
- "spec.clusterIP: Invalid value: <x>: field is immutable"
- "Forbidden: updates to statefulset spec for fields other than 'replicas', 'ordinals', 'template', 'updateStrategy', 'persistentVolumeClaimRetentionPolicy' and 'minReadySeconds' are forbidden"
alsoSeenAs:
- kubectl apply failed field is immutable
- deployment spec selector field is immutable
- kubernetes job or statefulset field is immutable
- service clusterip field is immutable
commands: [kubectl-apply, kubectl-edit, kubectl-delete, kubectl-get, kubectl-explain]
relatedTasks: []
relatedErrors: [err-kubectl-already-exists, err-kubectl-no-matches-for-kind]
status: draft
---

## What it means
You tried to update a Kubernetes object in place, but changed a field that Kubernetes locks permanently after creation. Common immutable fields include `spec.selector` on Deployments and StatefulSets, `spec.clusterIP` on Services, `spec.template` on Jobs, `spec.storageClassName` on PVCs, and data inside `immutable: true` ConfigMaps or Secrets.

## Likely causes
1. You changed label selectors (`spec.selector.matchLabels`) on an existing Deployment or StatefulSet.
2. You re-applied a `Job` manifest with a new image or command using the same `metadata.name` (Jobs are immutable once created).
3. You modified `spec.clusterIP` on an existing `Service` or tried to edit a `ConfigMap`/`Secret` marked `immutable: true`.
4. You applied a manifest exported from another cluster that still contains a hardcoded `spec.clusterIP`.

## How to fix it

### 1. Inspect the live immutable value on the cluster
```bash
kubectl get deployment myapp -o yaml | grep -A 5 "selector:"
```
> Shows the exact immutable value currently stored on the cluster so you can see whether your manifest changed it accidentally.

### 2. Revert the accidental field change (zero downtime)
```bash
kubectl explain deployment.spec.selector
kubectl apply -f k8s/deployment.yaml
```
> If the selector or `clusterIP` change was accidental, restore the original value in your YAML (or delete the hardcoded `spec.clusterIP` line) and re-apply cleanly without downtime.

### 3. Recreate a stateless object or Job when the change is intentional (destructive)
```bash
kubectl get job db-migrate -o wide
kubectl replace --force -f k8s/job.yaml
```
> **Warning:** `kubectl replace --force` deletes the existing resource and creates a new one, causing brief downtime for Deployments/Services and **permanent data loss** if run on a `PersistentVolumeClaim`. Always verify the resource type with `kubectl get` first; never run `--force` replacement on a live PVC or production database Service without a migration plan.

### 4. Use a new versioned name for Jobs or immutable ConfigMaps/Secrets
```bash
kubectl apply -f k8s/job-v2.yaml
```
> Gives each Job run or immutable ConfigMap/Secret a unique name (such as `db-migrate-20261220` or `app-config-v2`) so old and new resources never collide.

## Platform notes
- **PowerShell:** Replace `grep -A 5 "selector:"` with `Select-String "selector:" -Context 0,5`.
- **Helm / GitOps:** If Argo CD or Helm hits an immutable-field error on a Job, add a `hook` delete policy or include a short revision/hash suffix in the Job name.

## Prevent it
- Keep `spec.selector.matchLabels` minimal and stable (for example, `app: myapp` only)—never include release version numbers in `spec.selector`.
- Strip cluster-generated fields (`clusterIP`, `resourceVersion`, `uid`) when saving live manifests back to Git.

## See also
- [kubectl-apply](/command/kubectl-apply)
- [kubectl-get](/command/kubectl-get)
- [kubectl-delete](/command/kubectl-delete)
- [kubectl-explain](/command/kubectl-explain)
