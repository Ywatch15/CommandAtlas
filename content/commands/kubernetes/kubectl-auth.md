---
slug: kubectl-auth
name: kubectl auth
category: kubernetes
difficulty: intermediate
supportedOS: [linux, macos, windows]
platforms: [unix, powershell, cmd]
tags: [kubernetes, kubectl, rbac, auth, security, troubleshooting]
aliases: []
relatedCommands: [kubectl-config, kubectl-get, kubectl-describe, kubectl-apply]
alternatives: []
status: draft
---

## What is it?
`kubectl auth` checks authentication and Role-Based Access Control (RBAC) authorization against the Kubernetes API server. Use it to verify who you are logged in as (`whoami`) and whether your user or a ServiceAccount is allowed to perform a specific action (`can-i`).

## Why does it exist?
Before running destructive or namespace-scoped operations, or when debugging `Forbidden` errors from in-cluster workloads, `kubectl auth` gives an immediate, read-only answer from the API server's RBAC authorizer without modifying cluster state.

## Syntax
```bash
kubectl auth <subcommand> [OPTIONS]
```

## Flags
| Flag | Long | Type | Description |
| --- | --- | --- | --- |
| `-n` | `--namespace` | string | Target namespace for the permission check |
| | `--list` | boolean | List all allowed actions for the current user or impersonated identity |
| | `--as` | string | Username or ServiceAccount to impersonate (e.g. `system:serviceaccount:default:myapp`) |
| `-A` | `--all-namespaces` | boolean | Check permissions across all namespaces |

## Examples
1. Check whether you can perform a specific action:
   ```bash
   kubectl auth can-i create deployments -n production
   ```
   > Prints `yes` or `no` without modifying any cluster resources.

2. List all permissions granted in a namespace:
   ```bash
   kubectl auth can-i --list -n production
   ```
   > Displays a table of every resource, API group, and allowed verb (`get`, `list`, `create`, `delete`) for your active user in `production`.

3. Impersonate a ServiceAccount to debug pod RBAC errors:
   ```bash
   kubectl auth can-i get secrets --as=system:serviceaccount:default:myapp -n default
   ```
   > Prints `yes` or `no` from the perspective of the `myapp` ServiceAccount (requires impersonation privileges for your own user).

4. Inspect your active authenticated identity:
   ```bash
   kubectl auth whoami
   ```
   > Prints your `USERNAME`, `UID`, and `GROUPS` as recognized by the API server (requires Kubernetes 1.28+ with `SelfSubjectReview` enabled).

## Real-World Scenarios
- **Debugging a pod getting HTTP 403 from the Kubernetes API:** Use `kubectl auth can-i --as=system:serviceaccount:<ns>:<sa>` to verify whether the pod's `RoleBinding` is missing the required verb or API group.
- **Verifying CI/CD deploy tokens:** Check `kubectl auth can-i --list -n staging` to confirm a deployment service account follows least privilege.

## When should it NOT be used?
- Do not expect `kubectl auth can-i` to verify network policies or pod security admission—it checks RBAC API authorization only.

## Alternatives
- Inspecting `Role`, `ClusterRole`, `RoleBinding`, and `ClusterRoleBinding` manifests manually with `kubectl get` and `kubectl describe`.

## How it works internally
`kubectl auth can-i` submits a `SelfSubjectAccessReview` (or `SubjectAccessReview` when combined with `--as`) to the API server, which evaluates it through the configured authorizers (RBAC, webhook, etc.) and returns `allowed: true|false`. `kubectl auth whoami` submits a `SelfSubjectReview`.

## Performance Notes
Each invocation is a single lightweight API server request and completes in milliseconds.

## Security Notes
`kubectl auth` is read-only. Using `--as` requires the `impersonate` verb on `users`, `groups`, or `serviceaccounts` in the target cluster.

## Common Mistakes
- Forgetting `-n <namespace>` and accidentally checking permissions in `default` instead of the target namespace.
- Running `kubectl auth whoami` on clusters older than Kubernetes 1.28 without `SelfSubjectReview` enabled.

## Best Practices
- Test with `--as=system:serviceaccount:<ns>:<sa>` before changing RBAC bindings.
- Grant the minimum required verbs and resources instead of `cluster-admin`.

## Interview Questions
1. **Q:** How do you check if a ServiceAccount can read Secrets in the `default` namespace without exec-ing into a pod?
   **A:** Run `kubectl auth can-i get secrets --as=system:serviceaccount:default:<sa> -n default`.
2. **Q:** What Kubernetes API resource does `kubectl auth whoami` use?
   **A:** `SelfSubjectReview` (introduced in Kubernetes 1.28).

## Practice Problems
1. Check whether your current user can delete pods in the `kube-system` namespace using `kubectl auth can-i`.

## References
- [Kubernetes Docs: kubectl auth](https://kubernetes.io/docs/reference/kubectl/generated/kubectl_auth/)
- [kubectl-config](/command/kubectl-config)
- [kubectl-get](/command/kubectl-get)
- [kubectl-describe](/command/kubectl-describe)
- [kubectl-apply](/command/kubectl-apply)
