---
slug: err-k8s-errimageneverpull
title: "ErrImageNeverPull"
tool: kubectl
category: kubernetes
platforms: [any]
difficulty: beginner
signatures:
- "ErrImageNeverPull"
- "Container image \"<x>\" is not present with pull policy of Never"
alsoSeenAs:
- kubernetes pod stuck in errimageneverpull
- kind or minikube errimageneverpull local image
- container image is not present with pull policy of never
- local docker image not found by kubernetes pod
commands: [kubectl-get, kubectl-describe, kubectl-apply, kubectl-edit, kubectl-events]
relatedTasks: []
relatedErrors: [err-k8s-imagepullbackoff, err-k8s-crashloopbackoff]
status: draft
---

## What it means
Your pod sets `imagePullPolicy: Never`, instructing kubelet to only use an image already cached on that worker node—but the exact `image:tag` does not exist in the node's local container runtime.

## Likely causes
1. You built the image with local `docker build` on your laptop, but did not load it into your local Kubernetes cluster node (`kind`, `minikube`, or `k3d`).
2. There is a tag mismatch between the image loaded on the node (for example, `myapp:1.0`) and the tag requested in the Deployment (`myapp:latest`).
3. In a multi-node cluster, the image was loaded onto `worker-01`, but the pod was scheduled onto `worker-02`.

## How to fix it

### 1. Read the exact image name and node from pod events
```bash
kubectl events --for pod/myapp-6d9f8c7b4-xk2pq
kubectl get pod myapp-6d9f8c7b4-xk2pq -o wide
```
> Confirms the exact `image:tag` kubelet looked for and which `NODE` tried to start the pod.

### 2. Load your local image into the cluster node (kind / minikube / k3d)
```bash
# kind:
kind load docker-image myapp:dev --name kind
# minikube:
minikube image load myapp:dev
# k3d:
k3d image import myapp:dev -c mycluster
```
> Copies the locally built image directly into the cluster node's containerd/Docker runtime so `imagePullPolicy: Never` finds it immediately.

### 3. Or push to a registry and change imagePullPolicy to IfNotPresent
```bash
kubectl apply -f k8s/deployment.yaml
kubectl get pods -l app=myapp
```
> Update `spec.template.spec.containers[].imagePullPolicy` from `Never` to `IfNotPresent` (and use an explicit non-`:latest` tag), then apply so kubelet pulls the image automatically if missing.

## Platform notes
- **Linux, macOS, PowerShell, and cmd:** `kubectl`, `kind load`, `minikube image load`, and `k3d image import` work identically across all platforms.

## Prevent it
- Reserve `imagePullPolicy: Never` strictly for air-gapped nodes or local dev clusters where your build script runs `kind load` / `minikube image load` automatically.
- Always pair `imagePullPolicy: IfNotPresent` with explicit version tags (not `:latest`) so Kubernetes does not default back to `Always`.

## See also
- [kubectl-events](/command/kubectl-events)
- [kubectl-get](/command/kubectl-get)
- [kubectl-describe](/command/kubectl-describe)
- [kubectl-apply](/command/kubectl-apply)
