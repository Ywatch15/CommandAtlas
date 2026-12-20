---
slug: err-kubectl-x509-unknown-authority
title: "Unable to connect to the server: x509: certificate signed by unknown authority"
tool: kubectl
category: kubernetes
platforms: [any]
difficulty: intermediate
signatures:
- "Unable to connect to the server: x509: certificate signed by unknown authority"
- "Error from server: x509: certificate signed by unknown authority"
alsoSeenAs:
- kubectl x509 certificate signed by unknown authority
- kubectl fails after rebuilding cluster or minikube
- corporate proxy or vpn breaks kubectl tls certificate
- kubeconfig certificate authority mismatch
commands: [kubectl-config, kubectl-cluster-info]
relatedTasks: []
relatedErrors: [err-kubectl-unauthorized, err-kubectl-connection-refused]
status: draft
---

## What it means
`kubectl` reached the Kubernetes API server over HTTPS, but the server's TLS certificate was not signed by the Certificate Authority (CA) configured in your `~/.kube/config` (or your OS trust store). `kubectl` aborted to prevent talking to an untrusted or intercepted endpoint.

## Likely causes
1. The cluster was rebuilt, reset, or rotated its CA certificate, leaving stale `certificate-authority-data` in your local `~/.kube/config`.
2. A corporate VPN or TLS-inspecting proxy is intercepting HTTPS traffic to the API server and re-signing it with a corporate root CA not trusted by your kubeconfig.
3. Your active kubeconfig context points to the wrong cluster or references a `certificate-authority` file path that no longer exists on disk.
4. You copied a kubeconfig entry without its `certificate-authority-data` field.

## How to fix it

### 1. Inspect the active context and server URL in your kubeconfig
```bash
kubectl config current-context
kubectl config view --minify
```
> Displays the active cluster's `server:` URL and whether `certificate-authority-data` or a `certificate-authority:` file path is configured. Confirm you are targeting the right cluster.

### 2. Refresh your kubeconfig from the cluster or cloud provider
```bash
# Refresh from your cluster provider, for example:
# AWS EKS:   aws eks update-kubeconfig --name my-cluster --region us-east-1
# GCP GKE:   gcloud container clusters get-credentials my-cluster --region us-central1
# Azure AKS: az aks get-credentials --resource-group my-rg --name my-cluster
# Local kubeadm node: cp /etc/kubernetes/admin.conf ~/.kube/config
kubectl cluster-info
```
> Replaces the stale CA data with the cluster's current CA bundle and prints `Kubernetes control plane is running at https://...`.

### 3. Check for corporate proxy interception if the CA data is already fresh
```bash
env | grep -iE 'proxy|kubeconfig'
```
> Shows whether `HTTPS_PROXY` is routing API server traffic through a corporate proxy or whether `KUBECONFIG` points to an unexpected file. Add your cluster API domain or IP to `NO_PROXY` if it should bypass the corporate proxy.

## Platform notes
- **PowerShell:** Inspect environment variables with `Get-ChildItem Env: | Where-Object Name -Match 'PROXY|KUBECONFIG'`. Kubeconfig lives at `$env:USERPROFILE\.kube\config`.
- **Security warning:** Avoid using `--insecure-skip-tls-verify` or `insecure-skip-tls-verify: true` as a permanent fix—it disables TLS verification completely and exposes your bearer tokens and cluster traffic to interception.

## Prevent it
- Re-run your cluster's kubeconfig update command whenever you recreate a local (`kind`, `minikube`, `k3d`) or cloud cluster.
- Add internal cluster API domains and CIDR ranges to `NO_PROXY` on corporate networks.

## See also
- [kubectl-config](/command/kubectl-config)
- [kubectl-cluster-info](/command/kubectl-cluster-info)
