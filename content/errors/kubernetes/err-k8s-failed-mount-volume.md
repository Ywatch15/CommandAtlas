---
slug: err-k8s-failed-mount-volume
title: "Unable to attach or mount volumes: timed out waiting for the condition"
tool: kubectl
category: kubernetes
platforms: [any]
difficulty: intermediate
signatures:
- "Unable to attach or mount volumes: unmounted volumes=[<x>], unattached volumes=[<x>]: timed out waiting for the condition"
- "MountVolume.SetUp failed for volume \"<x>\" : <x>"
- "Multi-Attach error for volume \"<x>\" Volume is already exclusively attached to one node and can't be attached to another"
alsoSeenAs:
- kubernetes pod stuck in containercreating failedmount
- multi-attach error for volume pvc kubernetes
- mountvolume setup failed secret or configmap not found
- pod cannot mount persistent volume claim
commands: [kubectl-describe, kubectl-get, kubectl-apply, kubectl-delete, kubectl-events]
relatedTasks: []
relatedErrors: [err-k8s-createcontainerconfigerror, err-k8s-failed-scheduling-insufficient, err-kubectl-not-found]
status: draft
---

## What it means
The pod was scheduled onto a node, but kubelet could not attach or mount one of its volumes (a `PersistentVolumeClaim`, `Secret`, `ConfigMap`, or CSI volume) before the timeout expired. The pod stays stuck in `ContainerCreating` or `Init:0/1`.

## Likely causes
1. A `ReadWriteOnce` (RWO) block volume (such as AWS EBS or GCP PD) is still attached to an older pod on a different node during a `RollingUpdate`, triggering a `Multi-Attach error`.
2. A volume references a `Secret` or `ConfigMap` that does not exist in the pod's namespace.
3. The `PersistentVolumeClaim` is still `Pending` (missing StorageClass, quota exceeded, or zone mismatch) or the CSI driver on the node failed.
4. The node's cloud IAM permissions cannot attach the block storage volume.

## How to fix it

### 1. Read the exact volume error in pod events
```bash
kubectl events --for pod/myapp-6d9f8c7b4-xk2pq
```
> Shows whether the fault is `Multi-Attach error for volume ...`, `MountVolume.SetUp failed ... secret "..." not found`, or a CSI storage driver error.

### 2. Check PersistentVolumeClaim status and access mode
```bash
kubectl get pvc -o wide && kubectl describe pvc myapp-data
```
> Confirms whether the PVC is `Bound` or `Pending` and whether `ACCESS MODES` is `RWO` (single-node attach only).

### 3. Resolve a Multi-Attach deadlock on a ReadWriteOnce Deployment
```bash
kubectl get pods -l app=myapp -o wide
```
> If an old pod is still `Running` or `Terminating` on `worker-01` while the new pod is stuck in `ContainerCreating` on `worker-02`, switch the Deployment `strategy.type` from `RollingUpdate` to `Recreate` (or use a `StatefulSet`) and re-apply so the old pod detaches the volume before the new pod starts.

### 4. Delete a stuck Terminating pod only after verifying its node status
```bash
kubectl get pod myapp-old -o wide
kubectl delete pod myapp-old
```
> **Warning:** Never force-delete (`--force --grace-period=0`) a pod holding a `ReadWriteOnce` volume while its node is still alive—two nodes writing to one block volume can corrupt the filesystem. Check `kubectl get nodes` first; use a normal `kubectl delete pod` and wait for volume detachment to complete.

## Platform notes
- **Linux, macOS, PowerShell, and cmd:** `kubectl` commands and CSI/kubelet event messages are identical across all platforms.

## Prevent it
- Set `strategy.type: Recreate` on Deployments that mount `ReadWriteOnce` PVCs (or use `StatefulSet` with per-replica `volumeClaimTemplates`).
- Keep `StorageClass` set to `volumeBindingMode: WaitForFirstConsumer` so volumes are provisioned in the exact availability zone where the pod is scheduled.

## See also
- [kubectl-events](/command/kubectl-events)
- [kubectl-describe](/command/kubectl-describe)
- [kubectl-get](/command/kubectl-get)
- [kubectl-apply](/command/kubectl-apply)
- [kubectl-delete](/command/kubectl-delete)
