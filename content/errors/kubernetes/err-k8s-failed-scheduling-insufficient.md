---
slug: err-k8s-failed-scheduling-insufficient
title: "0/<x> nodes are available: <x> Insufficient <x>."
tool: kubectl
category: kubernetes
platforms: [any]
difficulty: intermediate
signatures:
- "0/<x> nodes are available: <x> Insufficient <x>."
- "0/<x> nodes are available: <x> Insufficient cpu."
- "0/<x> nodes are available: <x> Insufficient memory."
- "0/<x> nodes are available: <x> node(s) had untolerated taint <x>."
- "0/<x> nodes are available: <x> node(s) didn't match Pod's node affinity/selector."
alsoSeenAs:
- kubernetes pod stuck in pending insufficient cpu or memory
- failedscheduling 0 nodes are available
- pod pending untolerated taint or unschedulable node
- why is my kubernetes pod pending forever
commands: [kubectl-describe, kubectl-get, kubectl-top, kubectl-taint, kubectl-cordon, kubectl-events]
relatedTasks: []
relatedErrors: [err-k8s-oomkilled, err-k8s-failed-mount-volume]
status: draft
---

## What it means
The Kubernetes scheduler could not find any worker node able to fit your pod's resource `requests` (CPU, memory, GPU, or ephemeral storage) or placement constraints (taints, node selectors, affinity, or cordoned nodes). The pod remains `Pending` until capacity opens up or the spec changes.

## Likely causes
1. The pod's `resources.requests.cpu` or `resources.requests.memory` is larger than the remaining *allocatable* capacity on any single node (scheduling uses `requests`, not actual live usage).
2. A single pod requests more CPU or RAM than the total size of your largest worker node.
3. Worker nodes are cordoned (`SchedulingDisabled`), tainted (such as control-plane or GPU taints), or missing labels required by `nodeSelector`.
4. Cluster autoscaling is disabled or has hit its maximum node group count.

## How to fix it

### 1. Read the exact FailedScheduling reason on the Pending pod
```bash
kubectl events --for pod/myapp-6d9f8c7b4-m9v4t
```
> Shows the exact breakdown across all nodes, for example `0/3 nodes are available: 1 node(s) had untolerated taint {node-role.kubernetes.io/control-plane: }, 2 Insufficient memory.`

### 2. Inspect allocatable capacity vs allocated requests on every node
```bash
kubectl get nodes -o wide
kubectl describe nodes | grep -A 6 "Allocated resources:"
```
> Shows whether nodes are `Ready` (not `SchedulingDisabled`) and compares each node's already-reserved CPU/memory `Requests` percentage against 100%.

### 3. Lower oversized resource requests or scale out the node pool
```bash
kubectl describe pod myapp-6d9f8c7b4-m9v4t | grep -A 5 "Requests:"
kubectl apply -f k8s/deployment.yaml
```
> Check whether a typo (for example, `cpu: "4"` instead of `400m`, or `memory: "16Gi"` on an `8Gi` node) made the pod unschedulable, then apply realistic requests or add worker nodes.

### 4. Uncordon a node if it was left in maintenance mode
```bash
kubectl uncordon worker-02
```
> Marks `worker-02` schedulable again (`node/worker-02 uncordoned`) if `kubectl get nodes` showed `Ready,SchedulingDisabled` after maintenance.

## Platform notes
- **PowerShell:** Replace `grep -A 6 "Allocated resources:"` with `kubectl describe nodes | Select-String "Allocated resources:" -Context 0,6`.
- **Single-node local clusters (kind, minikube, k3d):** Check that the single node is not tainted or out of Docker Desktop VM RAM.

## Prevent it
- Set `resources.requests` based on real p50/p95 usage from `kubectl top pods` instead of guessing large reservations.
- Configure Cluster Autoscaler or Karpenter with alerts when node CPU or memory reservation exceeds 80%.

## See also
- [kubectl-describe](/command/kubectl-describe)
- [kubectl-events](/command/kubectl-events)
- [kubectl-get](/command/kubectl-get)
- [kubectl-top](/command/kubectl-top)
- [kubectl-cordon](/command/kubectl-cordon)
- [kubectl-taint](/command/kubectl-taint)
