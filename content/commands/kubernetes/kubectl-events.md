---
slug: kubectl-events
name: kubectl events
category: kubernetes
difficulty: beginner
supportedOS: [linux, macos, windows]
platforms: [unix, powershell, cmd]
tags: [kubernetes, kubectl, events, troubleshooting, debugging]
aliases: []
relatedCommands: [kubectl-describe, kubectl-get, kubectl-logs, kubectl-top]
alternatives: []
status: draft
---

## What is it?
`kubectl events` prints cluster events sorted chronologically by timestamp, replacing the older `kubectl get events --sort-by=.lastTimestamp` workaround. It lets you filter directly by a single pod, deployment, or event type (`Warning` vs `Normal`).

## Why does it exist?
Raw `kubectl get events` output is unsorted and noisy. `kubectl events` orders events from oldest to newest so the most recent failures appear at the bottom, and adds `--for` and `--types` filters for fast incident triage.

## Syntax
```bash
kubectl events [OPTIONS]
```

## Flags
| Flag | Long | Type | Description |
| --- | --- | --- | --- |
| `-n` | `--namespace` | string | Namespace to query events from |
| `-A` | `--all-namespaces` | boolean | List events across all namespaces |
| | `--for` | string | Filter events for a specific object (e.g. `pod/myapp` or `deployment/myapp`) |
| | `--types` | string | Filter by event type (`Normal` or `Warning`) |
| `-w` | `--watch` | boolean | Stream new events as they arrive |

## Examples
1. View sorted events in the current namespace:
   ```bash
   kubectl events
   ```
   > Prints `LAST SEEN`, `TYPE`, `REASON`, `OBJECT`, and `MESSAGE` ordered from oldest to newest so the latest failures appear at the bottom.

2. Filter events for one specific pod or deployment:
   ```bash
   kubectl events --for pod/myapp-6d9f8c7b4-xk2pq -n production
   ```
   > Shows only scheduling, volume mount, image pull, and probe events attached to that exact pod.

3. Show only Warning events across all namespaces:
   ```bash
   kubectl events --types=Warning -A
   ```
   > Strips routine `Normal` events and surfaces cluster-wide failures such as `FailedScheduling`, `FailedMount`, and `Unhealthy`.

4. Stream new events live during a deployment or incident:
   ```bash
   kubectl events --for deployment/myapp -w
   ```
   > Watches and prints new events in real time until you press `Ctrl+C`.

## Real-World Scenarios
- **Triaging a Pending or ContainerCreating pod:** Run `kubectl events --for pod/<name>` to see scheduling, PVC mount, or image pull errors immediately.
- **Monitoring a cluster-wide outage:** Run `kubectl events --types=Warning -A` to spot failing nodes, evicted pods, or probe failures across all namespaces.

## When should it NOT be used?
- Do not rely on `kubectl events` for long-term historical auditing—Kubernetes retains events only briefly (typically 1 hour) in etcd.
- Requires `kubectl` 1.26+; on older clusters, fall back to `kubectl get events --sort-by=.lastTimestamp`.

## Alternatives
- `kubectl get events --sort-by=.lastTimestamp` on older `kubectl` versions.
- `kubectl describe pod <name>` to view events alongside the pod spec and container states.

## How it works internally
`kubectl events` queries the `events.k8s.io/v1` (or core `v1`) Event API, filters by `involvedObject` when `--for` is specified, sorts results chronologically by timestamp, and streams updates via watch when `-w` is set.

## Performance Notes
Filtering with `--for` or `-n` keeps API server queries small and fast; `-A` on very large clusters can return hundreds of events.

## Security Notes
`kubectl events` is read-only and requires `get`/`list`/`watch` RBAC permissions on `events` in the target namespace(s).

## Common Mistakes
- Expecting events from hours or days ago to still appear—events expire after the API server's TTL (usually 1 hour).
- Forgetting `-n <namespace>` when filtering with `--for pod/<name>`.

## Best Practices
- Use `--types=Warning` during incidents to cut through routine `Normal` chatter.
- Use `--for` to isolate a single pod or deployment during rollouts.

## Interview Questions
1. **Q:** What advantage does `kubectl events` have over `kubectl get events`?
   **A:** It sorts chronologically by default and supports `--for` and `--types` filters directly.
2. **Q:** How long are Kubernetes events retained by default?
   **A:** Typically 1 hour (configured by `--event-ttl` on the API server).

## Practice Problems
1. Watch all `Warning` events across every namespace in real time using `kubectl events`.

## References
- [Kubernetes Docs: kubectl events](https://kubernetes.io/docs/reference/kubectl/generated/kubectl_events/)
- [kubectl-describe](/command/kubectl-describe)
- [kubectl-get](/command/kubectl-get)
- [kubectl-logs](/command/kubectl-logs)
- [kubectl-top](/command/kubectl-top)
