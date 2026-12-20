---
slug: err-kubectl-not-found
title: "Error from server (NotFound): <x> \"<x>\" not found"
tool: kubectl
category: kubernetes
platforms: [any]
difficulty: beginner
signatures:
- "Error from server (NotFound): <x> \"<x>\" not found"
- "Error from server (NotFound): namespaces \"<x>\" not found"
alsoSeenAs:
- kubectl error from server notfound pods not found
- kubectl describe or logs says pod not found
- kubernetes deployment or service not found in default namespace
- resource exists but kubectl says not found
commands: [kubectl-get, kubectl-config, kubectl-describe]
relatedTasks: []
relatedErrors: [err-kubectl-forbidden-rbac, err-k8s-createcontainerconfigerror, err-kubectl-no-matches-for-kind]
status: draft
---

## What it means
The API server understood the resource type you requested, searched the active namespace (or cluster scope), and found no object with that exact name.

## Likely causes
1. The resource lives in a different namespace than your current context (for example, `production` instead of `default`), and you omitted `-n <namespace>`.
2. Your kubeconfig is pointed at the wrong cluster context (for example, `minikube` instead of `staging`).
3. A Deployment rollout replaced the pod with a new randomly suffixed pod name, so the old pod name no longer exists.
4. There is a typo in the resource name or you passed a Deployment name where a Pod name was expected (or vice versa).

## How to fix it

### 1. Check your active cluster context and default namespace
```bash
kubectl config current-context
kubectl config view --minify --output 'jsonpath={..namespace}'; echo
```
> Prints the current cluster and active namespace (empty output means `default`). Switch contexts with `kubectl config use-context <name>` if needed.

### 2. Search for the resource across all namespaces
```bash
kubectl get pods,deployments,services -A | grep myapp
```
> Shows the exact `NAMESPACE` and current `NAME` of every matching object (in PowerShell, use `Select-String myapp` instead of `grep myapp`).

### 3. Re-run your command with the explicit namespace and current name
```bash
kubectl describe pod myapp-6d9f8c7b4-xk2pq -n production
```
> Targets the exact pod in its actual namespace cleanly.

## Platform notes
- **PowerShell:** Replace `grep myapp` with `Select-String myapp`, and omit `; echo` after `kubectl config view --minify --output 'jsonpath={..namespace}'`.
- **cmd:** Use `findstr myapp` instead of `grep myapp`.

## Prevent it
- Pass `-n <namespace>` explicitly in scripts and runbooks instead of relying on the local kubeconfig default namespace.
- Target stable workload controllers (`kubectl logs deployment/myapp -n production`) rather than ephemeral pod names whenever possible.

## See also
- [kubectl-get](/command/kubectl-get)
- [kubectl-config](/command/kubectl-config)
- [kubectl-describe](/command/kubectl-describe)
