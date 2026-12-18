---
slug: err-kubectl-connection-refused
title: "The connection to the server localhost:8080 was refused"
tool: kubectl
category: kubernetes
platforms: [any]
difficulty: beginner
signatures:
  - "The connection to the server localhost:8080 was refused - did you specify the right host or port?"
  - "Unable to connect to the server: dial tcp <x>: connect: connection refused"
  - "Get \"http://localhost:8080/api?timeout=32s\": dial tcp 127.0.0.1:8080: connect: connection refused"
alsoSeenAs:
  - "kubectl defaults to localhost 8080 and fails"
  - "missing kubeconfig file for kubectl"
  - "kubectl cannot connect to kubernetes api server"
commands: [kubectl-config, kubectl-get]
relatedErrors: [err-k8s-crashloopbackoff, err-address-already-in-use]
status: draft
---

## What it means
`kubectl` could not find a valid kubeconfig file or active cluster context, so it fell back to its built-in default (`http://localhost:8080`)—or the API server in your kubeconfig is not running or reachable.

## Likely causes
1. `~/.kube/config` is missing, empty, or you are running under a different user (such as `sudo kubectl`).
2. Your `KUBECONFIG` environment variable points to a nonexistent or moved file.
3. Your local cluster (`minikube`, `kind`, `k3s`, Docker Desktop Kubernetes) is stopped, or an SSH tunnel/VPN to a private cluster is down.

## How to fix it
1. Check whether `KUBECONFIG` is set and inspect your current contexts:
   ```bash
   echo "KUBECONFIG=$KUBECONFIG" && kubectl config get-contexts
   ```
   > Lists available cluster contexts and marks the active one with `*` (or shows none if kubeconfig is missing).
2. Switch to your intended cluster context (or export the right kubeconfig path):
   ```bash
   kubectl config use-context my-cluster
   ```
   > Sets `current-context` in `~/.kube/config` so `kubectl` targets your real API server instead of `localhost:8080`.
3. Verify connectivity to the cluster API server:
   ```bash
   kubectl get nodes
   ```
   > Lists cluster nodes and their `Ready` status once kubeconfig and network connectivity are working.

## Platform notes
- **Windows PowerShell:** Check `$env:KUBECONFIG` and default `$env:USERPROFILE\.kube\config`.

## See also
- [kubectl-config](/command/kubectl-config)
- [kubectl-get](/command/kubectl-get)
