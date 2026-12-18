---
slug: err-k8s-crashloopbackoff
title: "CrashLoopBackOff"
tool: kubectl
category: kubernetes
platforms: [any]
difficulty: intermediate
signatures:
  - "CrashLoopBackOff"
  - "Back-off restarting failed container <x> in pod <x>"
  - "OOMKilled"
alsoSeenAs:
  - "kubernetes pod keeps restarting in CrashLoopBackOff"
  - "container exits immediately after starting in k8s"
  - "pod terminated with exit code 1 or 137"
commands: [kubectl-get, kubectl-logs, kubectl-describe]
relatedErrors: [err-k8s-imagepullbackoff, err-kubectl-connection-refused]
status: draft
---

## What it means
Kubernetes started your container, the main process exited (crashed or got killed by the kernel), and the kubelet is now waiting with exponential backoff (10s, 20s, 40s, up to 5m) before restarting it again.

## Likely causes
1. The application crashed on startup due to a missing environment variable, bad ConfigMap/Secret, or syntax error (exit code `1`).
2. The container exceeded its memory limit and was killed by the Linux OOM killer (`Reason: OOMKilled`, exit code `137`).
3. A `livenessProbe` failed repeatedly and forced kubelet to kill and restart the container.
4. The container image `CMD` / `ENTRYPOINT` exited immediately because there is no foreground process to keep it alive.

## How to fix it
1. Fetch logs from the *previous* crashed container instance (current logs are often empty during backoff):
   ```bash
   kubectl logs myapp-pod --previous --tail=80
   ```
   > Prints the final stdout/stderr lines emitted right before the container exited.
2. Inspect `Last State`, `Exit Code`, and `Events` on the pod:
   ```bash
   kubectl describe pod myapp-pod
   ```
   > Shows `Last State: Terminated`, `Reason: Error` or `OOMKilled`, `Exit Code: 1` or `137`, and any failing `Unhealthy` probe events.
3. Verify overall deployment pod status and restart counts:
   ```bash
   kubectl get pods -o wide
   ```
   > Shows `READY`, `STATUS`, `RESTARTS`, and the node running each pod.

## Prevent it
- Set realistic `resources.limits.memory` and add a `startupProbe` for slow-booting apps so `livenessProbe` does not kill them prematurely.

## See also
- [kubectl-logs](/command/kubectl-logs)
- [kubectl-describe](/command/kubectl-describe)
- [kubectl-get](/command/kubectl-get)
