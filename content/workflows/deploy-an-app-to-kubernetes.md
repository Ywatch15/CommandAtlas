---
slug: deploy-an-app-to-kubernetes
title: Deploy an App to Kubernetes
category: kubernetes
difficulty: intermediate
tags: [kubernetes, kubectl, deployment, rollout, devops]
estimatedTime: 10 minutes
prerequisites: []
steps:
  - command: kubectl-apply
    note: Dry-run your manifests first, then apply the Deployment and Service to the cluster.
  - command: kubectl-get
    note: Check that pods are scheduled and transitioning toward Running and Ready.
  - command: kubectl-describe
    note: Inspect the Deployment's events and ReplicaSet scaling details.
  - command: kubectl-logs
    note: Verify application startup output across the newly created pods.
  - command: kubectl-rollout
    note: Wait for the rollout to complete cleanly and confirm all replicas are available.
relatedWorkflows: [troubleshoot-a-failing-pod, roll-back-a-bad-kubernetes-deploy, connect-kubectl-to-a-cloud-cluster]
status: draft
---

## Overview
Applying Kubernetes YAML manifests blindly without checking your active cluster context or watching rollout health can silently leave pods stuck in `ImagePullBackOff` or deploy into the wrong environment. This workflow validates manifests first, applies them, verifies pod scheduling and logs, and waits for a clean rollout confirmation. Targets Linux, macOS, and Windows shells (PowerShell or Command Prompt); requires `kubectl` configured against your target cluster (`kubectl config current-context`).

## Workflow Execution

### Step 1: Validate and apply manifests with `kubectl-apply`
```bash
kubectl config current-context && kubectl apply --dry-run=client -f k8s/deployment.yaml -f k8s/service.yaml
kubectl apply -f k8s/deployment.yaml -f k8s/service.yaml
```
Prints your active cluster context so you do not deploy to the wrong environment, runs a client-side dry run (`--dry-run=client`) to catch YAML and schema errors without touching the cluster, and then applies the manifests (`deployment.apps/myapp configured` and `service/myapp created`).

Checking your context and dry-running first prevents accidental deployments to production or malformed manifests failing halfway through an apply.

### Step 2: Check pod and service status with `kubectl-get`
```bash
kubectl get deployments,pods,services -l app=myapp
```
Lists the Deployment's `READY` count (for example, `3/3`), each Pod's `STATUS` and `RESTARTS`, and the Service's `CLUSTER-IP` and `PORT(S)` filtered by label `-l app=myapp`.

Running `kubectl get` right after `apply` gives you an immediate health snapshot and surfaces scheduling or image-pull errors within seconds.

### Step 3: Inspect rollout events with `kubectl-describe`
```bash
kubectl describe deployment myapp
```
Prints the Deployment's container image tag, resource limits, update strategy, and the bottom `Events:` table showing ReplicaSet creation and scaling steps.

Checking `describe` confirms the controller actually picked up your new image tag or config change and shows scheduler or quota warnings if replicas fail to start.

### Step 4: Verify application startup output with `kubectl-logs`
```bash
kubectl logs -l app=myapp --tail=50 --prefix
```
Fetches the last 50 log lines from every pod matching `app=myapp`, prefixing each line with its pod and container name (`--prefix`).

Reading logs confirms the application initialized cleanly, connected to its dependencies, and is listening on the expected container port.

### Step 5: Confirm full rollout completion with `kubectl-rollout`
```bash
kubectl rollout status deployment/myapp --timeout=120s
```
Watches the rolling update until every new replica passes readiness probes and prints `deployment "myapp" successfully rolled out` (or exits non-zero after 120 seconds if the rollout stalls).

Waiting for `kubectl rollout status` gives you an authoritative pass/fail signal—essential both interactively and in CI/CD pipelines—so you know whether the release succeeded or needs an immediate rollback.

## References
- [kubectl-apply command reference](/command/kubectl-apply)
- [kubectl-get command reference](/command/kubectl-get)
- [kubectl-describe command reference](/command/kubectl-describe)
- [kubectl-logs command reference](/command/kubectl-logs)
- [kubectl-rollout command reference](/command/kubectl-rollout)
