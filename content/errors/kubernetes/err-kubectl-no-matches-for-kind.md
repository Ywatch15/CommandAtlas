---
slug: err-kubectl-no-matches-for-kind
title: "no matches for kind \"<x>\" in version \"<x>\""
tool: kubectl
category: kubernetes
platforms: [any]
difficulty: intermediate
signatures:
- "no matches for kind \"<x>\" in version \"<x>\""
- "error: resource mapping not found for name: \"<x>\" namespace: \"<x>\" from \"<x>\": no matches for kind \"<x>\" in version \"<x>\""
alsoSeenAs:
- kubectl apply no matches for kind ingress in version extensions v1beta1
- no matches for kind deployment or cronjob in version
- crd not installed no matches for kind certificate or virtualservice
- kubernetes apiVersion removed after cluster upgrade
commands: [kubectl-apply, kubectl-api-resources, kubectl-explain]
relatedTasks: []
relatedErrors: [err-kubectl-not-found, err-kubectl-invalid-immutable-field]
status: draft
---

## What it means
The Kubernetes API server does not recognize the combination of `kind` and `apiVersion` in your manifest. Either that API version was deprecated and removed in your cluster's Kubernetes version, or the CustomResourceDefinition (CRD) defining that `kind` is not installed yet.

## Likely causes
1. Your manifest uses a removed beta `apiVersion` (such as `extensions/v1beta1` for `Ingress` or `Deployment`, `batch/v1beta1` for `CronJob`, or `policy/v1beta1` for `PodDisruptionBudget`).
2. You applied a Custom Resource (such as cert-manager `Certificate`, Argo CD `Application`, or Istio `VirtualService`) before installing its operator or CRDs.
3. There is a typo or wrong casing in `apiVersion` or `kind` (for example, `apps/v1beta1` instead of `apps/v1`, or `ingress` instead of `Ingress`).

## How to fix it

### 1. Check which API versions your cluster supports for that kind
```bash
kubectl api-resources | grep -i ingress
```
> Prints the exact supported `APIVERSION` and `KIND` columns (for example, `networking.k8s.io/v1` and `Ingress`). If nothing prints, the CRD is not installed in this cluster.

### 2. Inspect the current schema for the supported resource
```bash
kubectl explain ingress --api-version=networking.k8s.io/v1
```
> Confirms the required `apiVersion` and top-level fields so you can migrate old manifest fields cleanly.

### 3. Install missing CRDs first if using a Custom Resource
```bash
kubectl get crds | grep -i cert-manager
```
> Lists installed CRDs. If the expected CRD is absent, install the operator/CRD bundle first, then re-apply your Custom Resource manifest.

### 4. Validate the updated manifest before applying
```bash
kubectl apply --dry-run=server -f k8s/ingress.yaml && kubectl apply -f k8s/ingress.yaml
```
> Confirms the API server accepts the updated `apiVersion` and schema, then applies the resource cleanly.

## Platform notes
- **PowerShell:** Replace `grep -i ingress` with `Select-String -Pattern ingress`.
- **cmd:** Replace `grep -i ingress` with `findstr /i ingress`.

## Prevent it
- Check `kubectl api-resources` before upgrading a cluster and replace deprecated `v1beta1` manifests with their GA (`v1`) equivalents.
- Separate CRD installation from Custom Resource manifests in CI/CD pipelines so CRDs are registered before resources that depend on them.

## See also
- [kubectl-api-resources](/command/kubectl-api-resources)
- [kubectl-explain](/command/kubectl-explain)
- [kubectl-apply](/command/kubectl-apply)
