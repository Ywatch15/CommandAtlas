---
slug: connect-kubectl-to-a-cloud-cluster
title: Connect kubectl to a Managed Cluster
category: cloud-cli
difficulty: intermediate
tags: [kubernetes, eks, kubectl, kubeconfig, cloud-cli]
estimatedTime: 5 minutes
prerequisites: []
steps:
  - command: aws-eks-update-kubeconfig
    note: Fetch cluster endpoint and authentication settings into your local kubeconfig file.
  - command: kubectl-config
    note: Verify the active context points to the intended cluster before running cluster commands.
  - command: kubectl-get
    note: Query nodes and namespaces to prove authentication and RBAC access work end to end.
relatedWorkflows: [deploy-an-app-to-kubernetes, publish-a-static-site-to-s3, troubleshoot-a-failing-pod]
status: draft
---

## Overview
A freshly created cloud Kubernetes cluster is unreachable from `kubectl` until its API endpoint, certificate authority, and cloud auth token plugin are merged into `~/.kube/config`. This workflow writes the cluster credentials cleanly, confirms your active context so you do not mix staging and production, and verifies live API access. Targets Linux, macOS, and Windows shells (PowerShell or Command Prompt); requires `kubectl` plus the AWS CLI (`aws`) authenticated to your account (for Azure AKS, replace Step 1 with `az aks get-credentials --resource-group <rg> --name <cluster>`; for Google GKE, use `gcloud container clusters get-credentials <cluster> --region <region>`).

## Workflow Execution

### Step 1: Merge cluster credentials into kubeconfig with `aws-eks-update-kubeconfig`
```bash
aws eks update-kubeconfig --region us-east-1 --name prod-cluster --alias prod-eks
```
Queries AWS EKS for `prod-cluster`'s API server URL and CA certificate, merges an exec-authenticator entry into `~/.kube/config` under the short alias `prod-eks`, and sets it as the active context (`Added new context prod-eks to /home/alex/.kube/config`).

Giving the context a clear `--alias` (like `prod-eks` or `staging-eks`) instead of the default long ARN makes it immediately obvious which environment you are targeting whenever you inspect your prompt or context list.

### Step 2: Confirm the active context with `kubectl-config`
```bash
kubectl config current-context && kubectl config get-contexts
```
Prints `prod-eks` followed by a table of every configured cluster context with `*` marking the active one. Switch between clusters safely anytime with `kubectl config use-context <name>`.

Verifying `current-context` before running any `kubectl apply` or `delete` prevents accidentally mutating production when you meant to work in staging.

### Step 3: Verify cluster connectivity and permissions with `kubectl-get`
```bash
kubectl get nodes && kubectl get namespaces
```
Authenticates against the Kubernetes API server and lists worker node names, `STATUS` (`Ready`), Kubernetes versions, and available namespaces.

Running a read-only `kubectl get` confirms three things at once: network reachability to the control plane, valid IAM-to-Kubernetes token generation, and sufficient RBAC permissions for your user or role.

## References
- [aws-eks-update-kubeconfig command reference](/command/aws-eks-update-kubeconfig)
- [kubectl-config command reference](/command/kubectl-config)
- [kubectl-get command reference](/command/kubectl-get)
