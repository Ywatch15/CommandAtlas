---
slug: troubleshoot-a-failing-pod
title: Troubleshoot a Failing Pod
category: kubernetes
difficulty: intermediate
tags: [kubernetes, kubectl, troubleshooting, pods, debugging]
estimatedTime: 10 minutes
prerequisites: []
steps:
  - command: kubectl-get
    note: Identify the failing pod's exact phase, restart count, and assigned node.
  - command: kubectl-describe
    note: Read the pod's Events section and container termination reason (such as OOMKilled or ImagePullBackOff).
  - command: kubectl-logs
    note: Inspect logs from the previous crashed container instance before it restarted.
  - command: kubectl-exec
    note: Open a shell inside a running pod to verify environment variables, mounts, and network connectivity.
  - command: kubectl-top
    note: Check live CPU and memory usage against the pod's configured resource limits.
relatedWorkflows: [deploy-an-app-to-kubernetes, roll-back-a-bad-kubernetes-deploy, debug-a-crashing-container]
status: draft
---

## Overview
A Kubernetes pod can fail before its container ever starts (`Pending`, `ImagePullBackOff`) or crash repeatedly after startup (`CrashLoopBackOff`, `OOMKilled`). This workflow inspects pod state, cluster events, previous-instance logs, live container internals, and resource consumption in order so you pinpoint the root cause quickly. Targets Linux, macOS, and Windows shells (PowerShell or Command Prompt); requires `kubectl` access to the target namespace (and `metrics-server` installed in the cluster for Step 5).

## Workflow Execution

### Step 1: Check pod status, restarts, and node with `kubectl-get`
```bash
kubectl get pods -o wide
```
Lists every pod in the current namespace with `READY`, `STATUS` (`Pending`, `ImagePullBackOff`, `CrashLoopBackOff`), `RESTARTS`, `IP`, and `NODE`. Copy the exact failing pod name (for example, `myapp-6d9f8c7b4-xk2pq`).

Starting with `kubectl get pods -o wide` immediately tells you whether the pod failed before starting (`Pending`/`ImagePullBackOff`) or started and crashed (`CrashLoopBackOff`).

### Step 2: Read pod events and termination reason with `kubectl-describe`
```bash
kubectl describe pod myapp-6d9f8c7b4-xk2pq
```
Shows the container's `State` and `Last State` (including `Reason: OOMKilled` or `Exit Code: 1`), mounted volumes/secrets, probes, and the chronological `Events:` table at the bottom.

Always check `describe` before `logs`: if the scheduler cannot fit the pod due to insufficient CPU/RAM, or the kubelet cannot pull the image or mount a missing ConfigMap, `Events:` explains the failure immediately while `logs` would still be empty.

### Step 3: Read logs from the crashed container with `kubectl-logs`
```bash
kubectl logs myapp-6d9f8c7b4-xk2pq --previous --tail=100
```
Fetches the last 100 lines from the *previous* terminated container instance (`--previous`)—if the pod has not restarted yet, omit `--previous` (and add `-c <container-name>` for multi-container pods).

In a `CrashLoopBackOff`, plain `kubectl logs` often shows only the first two startup lines of the newly restarted container; `--previous` captures the actual stack trace or fatal error that killed it.

### Step 4: Inspect the live environment with `kubectl-exec`
```bash
kubectl exec -it myapp-6d9f8c7b4-xk2pq -- sh
```
Opens an interactive shell inside a running pod so you can check mounted config files (`ls -la /etc/config`), environment variables (`env`), or DNS/service connectivity to internal databases.

Use `kubectl exec` when logs and events are clean but the pod fails readiness probes or cannot reach an upstream service—inspecting from inside the pod's exact network namespace reveals broken DNS, missing secrets, or firewall rules immediately.

### Step 5: Check live CPU and memory usage with `kubectl-top`
```bash
kubectl top pod myapp-6d9f8c7b4-xk2pq --containers
```
Prints real-time CPU (millicores) and memory (`Mi`) consumption for each container in the pod. Compare these numbers against the `Limits` shown in Step 2's `kubectl describe` output.

Checking `kubectl top` confirms whether memory is steadily climbing toward an `OOMKilled` limit or CPU throttling is causing liveness probes to time out.

## References
- [kubectl-get command reference](/command/kubectl-get)
- [kubectl-describe command reference](/command/kubectl-describe)
- [kubectl-logs command reference](/command/kubectl-logs)
- [kubectl-exec command reference](/command/kubectl-exec)
- [kubectl-top command reference](/command/kubectl-top)
