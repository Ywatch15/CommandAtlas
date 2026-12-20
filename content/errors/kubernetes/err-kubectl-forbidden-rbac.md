---
slug: err-kubectl-forbidden-rbac
title: "Error from server (Forbidden): <x> is forbidden"
tool: kubectl
category: kubernetes
platforms: [any]
difficulty: intermediate
signatures:
- "Error from server (Forbidden): <x> is forbidden: User \"<x>\" cannot <x> resource \"<x>\" in API group \"<x>\" in the namespace \"<x>\""
- "Error from server (Forbidden): <x> \"<x>\" is forbidden: User \"<x>\" cannot <x> resource \"<x>\" in API group \"<x>\" at the cluster scope"
alsoSeenAs:
- kubectl error from server forbidden rbac
- user cannot list pods in namespace default
- serviceaccount is forbidden from getting secrets or configmaps
- kubectl access denied forbidden
commands: [kubectl-auth, kubectl-get, kubectl-config, kubectl-describe]
relatedTasks: []
relatedErrors: [err-kubectl-unauthorized, err-kubectl-not-found]
status: draft
---

## What it means
The Kubernetes API server successfully authenticated who you are, but Role-Based Access Control (RBAC) denied the action because no `RoleBinding` or `ClusterRoleBinding` grants your user, group, or ServiceAccount that verb on that resource in that namespace.

## Likely causes
1. You ran a command against the wrong namespace (such as `default` or `-A` cluster-wide) when your role only grants access to a specific team namespace.
2. Your active kubeconfig context points to a read-only user or a different cluster than intended.
3. An in-cluster pod's `ServiceAccount` lacks a `Role` + `RoleBinding` for the Kubernetes API calls it makes.
4. You tried to create or modify a cluster-scoped resource (like `Nodes` or `ClusterRoles`) with only namespace-scoped permissions.

## How to fix it

### 1. Verify your active cluster context, namespace, and identity
```bash
kubectl config current-context
kubectl auth whoami
```
> Confirms which cluster you are talking to and the exact `USERNAME` and `GROUPS` the API server sees.

### 2. List what your user is actually allowed to do in the target namespace
```bash
kubectl auth can-i --list -n my-namespace
```
> Prints every resource and verb granted to you in `my-namespace`. If you have access in `my-namespace` but ran `kubectl get pods` in `default`, pass `-n my-namespace`.

### 3. Test a ServiceAccount's permissions (for in-cluster pod errors)
```bash
kubectl auth can-i get configmaps --as=system:serviceaccount:my-namespace:myapp -n my-namespace
```
> Prints `no` if the pod's `ServiceAccount` is missing the required RBAC binding.

### 4. Inspect existing RoleBindings and grant the minimum needed Role
```bash
kubectl get rolebindings,clusterrolebindings -n my-namespace
kubectl describe rolebinding my-binding -n my-namespace
```
> Shows which `Role` and `Subjects` are currently bound so a cluster admin can attach the least-privilege `Role` (avoid granting `cluster-admin` to application ServiceAccounts).

## Platform notes
- **Linux, macOS, PowerShell, and cmd:** Commands and error messages are identical across all platforms. On cloud clusters (EKS, GKE, AKS), IAM-to-Kubernetes group mappings can also control which RBAC groups your user receives.

## Prevent it
- Set your default namespace per context with `kubectl config set-context --current --namespace=my-namespace` so you do not accidentally query `default`.
- Define dedicated least-privilege `ServiceAccount`, `Role`, and `RoleBinding` manifests alongside every workload that talks to the Kubernetes API.

## See also
- [kubectl-auth](/command/kubectl-auth)
- [kubectl-config](/command/kubectl-config)
- [kubectl-get](/command/kubectl-get)
- [kubectl-describe](/command/kubectl-describe)
