---
slug: err-kubectl-unauthorized
title: "error: You must be logged in to the server (Unauthorized)"
tool: kubectl
category: kubernetes
platforms: [any]
difficulty: beginner
signatures:
- "error: You must be logged in to the server (Unauthorized)"
- "error: You must be logged in to the server (the server has asked for the client to provide credentials)"
alsoSeenAs:
- kubectl must be logged in to the server unauthorized
- eks or gke kubectl unauthorized after token expired
- kubectl client certificate expired unauthorized
- kubectl works earlier then says unauthorized
commands: [kubectl-config, kubectl-cluster-info, kubectl-auth]
relatedTasks: []
relatedErrors: [err-kubectl-forbidden-rbac, err-kubectl-x509-unknown-authority]
status: draft
---

## What it means
The Kubernetes API server received your request, but could not authenticate your identity—either no credentials were sent, your bearer/OIDC/cloud token expired, or your client certificate is no longer valid.

## Likely causes
1. Your short-lived cloud IAM, SSO, or OIDC login session (AWS SSO, `gcloud auth`, `az login`, or Dex/Keycloak) expired.
2. Your active kubeconfig context points to a cluster whose client certificate expired or was rotated.
3. On managed clusters (such as AWS EKS), your active IAM user/role is not mapped in EKS Access Entries or the `aws-auth` ConfigMap.
4. Your local system clock is skewed by several minutes, causing token timestamps to fail validation.

## How to fix it

### 1. Check your active kubeconfig context and auth method
```bash
kubectl config current-context
kubectl config view --minify
```
> Shows which cluster and user entry `kubectl` is using, including whether it authenticates via an `exec:` cloud credential plugin, a static token, or a client certificate.

### 2. Re-authenticate with your cloud provider or OIDC issuer
```bash
# Re-authenticate with your provider, for example:
# AWS SSO:   aws sso login --profile my-profile
# GCP:       gcloud auth login
# Azure:     az login
kubectl auth whoami
```
> Refreshes your short-lived token; `kubectl auth whoami` prints your authenticated `USERNAME` and `GROUPS` once accepted by the API server.

### 3. Regenerate kubeconfig if your client certificate or token was rotated
```bash
# Refresh kubeconfig from your cluster admin or cloud CLI, then verify:
kubectl cluster-info
```
> Confirms your updated credentials authenticate cleanly against the control plane.

### 4. Verify your local system clock if tokens still fail immediately
```bash
date -u
```
> Compare against current UTC time. If your laptop or VM clock drifted by more than a few minutes (common after VM sleep/resume), resync NTP before retrying.

## Platform notes
- **PowerShell:** Check the active `KUBECONFIG` path with `$env:KUBECONFIG` and current UTC time with `(Get-Date).ToUniversalTime()`. If you use AWS profiles, confirm `$env:AWS_PROFILE` matches the profile that has cluster access.
- **Linux and macOS:** Check `env | grep -E 'KUBECONFIG|AWS_PROFILE'` to make sure an old shell export is not overriding your intended credentials.

## Prevent it
- Use short-lived SSO/OIDC credential plugins (`exec:` in kubeconfig) instead of static long-lived tokens, and keep NTP time sync enabled on development VMs.

## See also
- [kubectl-config](/command/kubectl-config)
- [kubectl-auth](/command/kubectl-auth)
- [kubectl-cluster-info](/command/kubectl-cluster-info)
