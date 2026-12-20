---
slug: err-k8s-oomkilled
title: "OOMKilled"
tool: kubectl
category: kubernetes
platforms: [any]
difficulty: beginner
signatures:
- "Reason: OOMKilled"
- "Exit Code: 137"
alsoSeenAs:
- kubernetes pod killed exit code 137
- pod keeps restarting with oomkilled
- container terminated due to out of memory in kubernetes
- crashloopbackoff caused by oomkilled
- kubernetes memory limit exceeded
commands: [kubectl-get, kubectl-describe, kubectl-top, kubectl-logs, kubectl-edit, kubectl-apply, kubectl-events]
relatedTasks: []
relatedErrors: [err-k8s-crashloopbackoff, err-k8s-failed-scheduling-insufficient]
status: draft
---

## What it means
The Linux kernel's Out-Of-Memory (OOM) killer terminated a container inside your pod with `SIGKILL` (exit code `137`) because the container exceeded its configured `resources.limits.memory`—or because the worker node itself ran out of available RAM.

## Likely causes
1. The container's `resources.limits.memory` is set too low for its normal working set or traffic spikes.
2. The application has a memory leak or unbounded in-memory cache that grows until it hits the cgroup limit.
3. A runtime (such as the JVM or Node.js) was configured with a heap size larger than the container's memory limit.
4. The worker node is memory-overcommitted (requests set much lower than limits) and the kernel killed the pod to protect the node.

## How to fix it

### 1. Confirm OOMKilled and inspect the configured memory limit
```bash
kubectl describe pod myapp-6d9f8c7b4-xk2pq
```
> Look under `Containers > Last State` for `Reason: OOMKilled` and `Exit Code: 137`, and check `Limits: memory:` in the same block.

### 2. Check live memory usage and recent logs before the kill
```bash
kubectl top pod myapp-6d9f8c7b4-xk2pq --containers
kubectl logs myapp-6d9f8c7b4-xk2pq --previous --tail=50
```
> `kubectl top` shows whether memory climbs right up to the limit; `--previous` reveals what request, batch job, or allocation ran immediately before the kernel terminated the process.

### 3. Raise the memory limit in your Deployment manifest and apply it
```bash
kubectl apply -f k8s/deployment.yaml
kubectl rollout status deployment/myapp --timeout=120s
```
> Updates `spec.template.spec.containers[].resources.limits.memory` (and aligns `requests.memory` close to normal usage) and confirms the new pods start cleanly without restarts.

### 4. Tune runtime heap flags to stay below the container limit
```bash
kubectl set env deployment/myapp NODE_OPTIONS="--max-old-space-size=384"
```
> Caps the Node.js heap (for Java, pass `-XX:MaxRAMPercentage=75.0` via `JAVA_TOOL_OPTIONS`) inside a `512Mi` container so garbage collection runs before the kernel kills the process.

## Platform notes
- **Linux, macOS, PowerShell, and cmd:** `kubectl` commands and `OOMKilled` status fields are identical across all client platforms. `kubectl top` requires `metrics-server` to be installed in the cluster.

## Prevent it
- Set `requests.memory` equal to `limits.memory` for memory-sensitive production workloads (`Guaranteed` QoS class) so the scheduler only places them on nodes with sufficient free RAM.
- Alert when container memory working-set usage stays above 80% of its limit.

## See also
- [kubectl-describe](/command/kubectl-describe)
- [kubectl-top](/command/kubectl-top)
- [kubectl-logs](/command/kubectl-logs)
- [kubectl-apply](/command/kubectl-apply)
- [kubectl-events](/command/kubectl-events)
