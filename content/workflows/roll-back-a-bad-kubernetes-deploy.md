---
slug: roll-back-a-bad-kubernetes-deploy
title: Roll Back a Bad Kubernetes Deploy
category: kubernetes
difficulty: intermediate
tags: [kubernetes, kubectl, rollback, incident-response, deployment]
estimatedTime: 5 minutes
prerequisites: []
steps:
  - command: kubectl-rollout
    note: Inspect revision history, undo the broken Deployment to the last known-good revision, and watch rollout status.
  - command: kubectl-get
    note: Confirm the previous ReplicaSet scaled back up and all replacement pods are Running and Ready.
  - command: kubectl-describe
    note: Verify the Deployment's active image tag and revision events match the restored release.
relatedWorkflows: [deploy-an-app-to-kubernetes, troubleshoot-a-failing-pod, release-with-helm]
status: draft
---

## Overview
When a new Kubernetes release spikes 500 errors or stalls in `CrashLoopBackOff`, restoring service immediately matters more than debugging live in production. This workflow inspects the Deployment's revision history, rolls back cleanly to the previous known-good ReplicaSet, and verifies the restored pods and image version. Targets Linux, macOS, and Windows shells (PowerShell or Command Prompt); requires `kubectl` configured against your target cluster and a Deployment with `revisionHistoryLimit` enabled (the Kubernetes default is 10).

## Workflow Execution

### Step 1: Inspect revision history and undo the release with `kubectl-rollout`
```bash
kubectl rollout history deployment/myapp
kubectl rollout undo deployment/myapp
kubectl rollout status deployment/myapp --timeout=120s
```
Lists available Deployment revisions first so you see which revision you are reverting from (pass `--to-revision=<N>` if you need to roll back more than one release), triggers `kubectl rollout undo` to restore the previous ReplicaSet template, and waits until `deployment "myapp" successfully rolled out` appears.

Checking `rollout history` before running `undo` prevents accidentally reverting to an earlier broken revision if two bad deploys happened back to back.

### Step 2: Verify ReplicaSets and pod readiness with `kubectl-get`
```bash
kubectl get replicasets,pods -l app=myapp
```
Displays all ReplicaSets and Pods for `myapp`. Confirm the *previous* healthy ReplicaSet now shows full `DESIRED`/`CURRENT`/`READY` counts (for example, `3/3`), the bad ReplicaSet scaled down to `0`, and every active pod is `Running` with `1/1` Ready.

Checking both ReplicaSets and Pods confirms no broken pods from the failed release remain serving traffic behind the Service.

### Step 3: Confirm the restored image and events with `kubectl-describe`
```bash
kubectl describe deployment myapp
```
Inspects the Deployment's `Pod Template -> Containers -> Image` field and the bottom `Events:` log to verify the cluster is running the expected prior image tag and scaled down the bad ReplicaSet cleanly.

Verifying the active image tag closes the incident safely—note that if your cluster uses GitOps (such as Argo CD or Flux) or you re-run CI without reverting the bad commit in Git, the next sync will re-apply the broken manifest, so follow up by reverting the commit in Git.

## References
- [kubectl-rollout command reference](/command/kubectl-rollout)
- [kubectl-get command reference](/command/kubectl-get)
- [kubectl-describe command reference](/command/kubectl-describe)
