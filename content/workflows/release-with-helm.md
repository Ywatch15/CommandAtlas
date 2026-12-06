---
slug: release-with-helm
title: Release and Roll Back With Helm
category: devops-utilities
difficulty: intermediate
tags: [helm, kubernetes, releases, rollback, devops]
estimatedTime: 10 minutes
prerequisites: []
steps:
  - command: helm-repo-add
    note: Register the chart repository and refresh your local chart index.
  - command: helm-install
    note: Dry-run the chart template first, then install the initial release into a dedicated namespace.
  - command: helm-list
    note: Confirm the release status, chart version, and revision number.
  - command: helm-upgrade
    note: Apply a configuration or chart update safely with atomic rollback on failure.
  - command: helm-rollback
    note: Revert immediately to a previous healthy revision if an upgrade causes regressions.
relatedWorkflows: [deploy-an-app-to-kubernetes, roll-back-a-bad-kubernetes-deploy, connect-kubectl-to-a-cloud-cluster]
status: draft
---

## Overview
Managing multi-file Kubernetes manifests by hand for third-party apps like Redis, PostgreSQL, or ingress controllers gets error-prone quickly. This workflow adds a Helm chart repository, installs a release safely after a dry run, upgrades its configuration, and rolls back cleanly when a change breaks. Targets Linux, macOS, and Windows shells (PowerShell or Command Prompt); requires Helm v3 and `kubectl` configured against your target Kubernetes cluster.

## Workflow Execution

### Step 1: Register the chart repository with `helm-repo-add`
```bash
helm repo add bitnami https://charts.bitnami.com/bitnami && helm repo update
```
Adds the `bitnami` chart repository to your local Helm configuration and fetches the latest chart index (`Successfully got an update from the "bitnami" chart repository`).

Running `helm repo update` right after `helm repo add` ensures you install a current, patched chart version rather than a stale cached index.

### Step 2: Dry-run and install the release with `helm-install`
```bash
helm install my-redis bitnami/redis --namespace apps --create-namespace --dry-run --debug
helm install my-redis bitnami/redis --namespace apps --create-namespace --wait
```
First renders the full Kubernetes YAML locally (`--dry-run --debug`) without touching the cluster so you can inspect generated Services, Secrets, and resource limits. Once verified, the second command installs `my-redis` into the `apps` namespace and waits (`--wait`) until all pods become Ready.

Dry-running before `helm install` catches invalid `--set` overrides or missing values files before creating half-configured resources in the cluster.

### Step 3: Verify the installed release with `helm-list`
```bash
helm list --namespace apps
```
Prints a summary table showing `NAME` (`my-redis`), `NAMESPACE` (`apps`), `REVISION` (`1`), `STATUS` (`deployed`), `CHART`, and `APP VERSION`.

Checking `helm list` confirms the release reached `deployed` status rather than `failed` or `pending-install`, and records revision `1` as your known-good baseline.

### Step 4: Apply a configuration update with `helm-upgrade`
```bash
helm upgrade my-redis bitnami/redis --namespace apps -f values-prod.yaml --atomic --timeout 3m
```
Applies your updated `values-prod.yaml` overrides and increments the release to revision `2`. Passing `--atomic` instructs Helm to automatically roll back to revision `1` if the upgraded pods fail to become Ready within 3 minutes.

Using a version-controlled `-f values-prod.yaml` file (rather than scattered `--set` flags) keeps configuration reproducible, and `--atomic` protects you from leaving a broken upgrade running in production.

### Step 5: Revert a bad release with `helm-rollback`
```bash
helm history my-redis --namespace apps
helm rollback my-redis 1 --namespace apps --wait
```
Displays every revision and its description via `helm history`, then rolls `my-redis` back to revision `1` and waits for the restored pods to become Ready (Helm records the rollback itself as revision `3`).

Checking `helm history` before `helm rollback` ensures you revert to an explicitly verified revision instead of guessing how many steps back to go.

## References
- [helm-repo-add command reference](/command/helm-repo-add)
- [helm-install command reference](/command/helm-install)
- [helm-list command reference](/command/helm-list)
- [helm-upgrade command reference](/command/helm-upgrade)
- [helm-rollback command reference](/command/helm-rollback)
