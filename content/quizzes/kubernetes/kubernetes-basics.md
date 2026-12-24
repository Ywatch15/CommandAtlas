---
title: Kubernetes essentials quiz
passMark: 70
questions:
  - id: q1
    type: mcq
    prompt: Which command lists pods in all namespaces across the cluster?
    options: ["kubectl get pods", "kubectl get pods -A", "kubectl describe pods", "kubectl top pods"]
    answer: 1
    explain: "`-A` (`--all-namespaces`) lists pods across every namespace. Omitting it shows only the active default namespace."
    commandRef: kubectl-get
  - id: q2
    type: mcq
    prompt: Which command displays detailed events, conditions, and status reasons for a failing pod named `web-1`?
    options: ["kubectl describe pod web-1", "kubectl delete pod web-1", "kubectl scale pod web-1", "kubectl label pod web-1"]
    answer: 0
    explain: "`kubectl describe` prints scheduling events, image pull errors, and exit reasons. `kubectl delete` removes the pod without explaining why it failed."
    commandRef: kubectl-describe
  - id: q3
    type: mcq
    prompt: Which command streams live logs from a pod named `api-0`?
    options: ["kubectl logs -f api-0", "kubectl events api-0", "kubectl explain pod", "kubectl get pod api-0"]
    answer: 0
    explain: "`kubectl logs -f` follows the container stdout stream continuously. `kubectl events` shows cluster lifecycle events rather than app logs."
    commandRef: kubectl-logs
  - id: q4
    type: mcq
    prompt: Which command applies declarative YAML manifests from a file named `deployment.yaml`?
    options: ["kubectl apply -f deployment.yaml", "kubectl exec -f deployment.yaml", "kubectl port-forward -f deployment.yaml", "kubectl cordon deployment.yaml"]
    answer: 0
    explain: "`kubectl apply -f` creates or updates resources declaratively from a manifest file. `kubectl exec` runs a command inside a running container."
    commandRef: kubectl-apply
  - id: q5
    type: mcq
    prompt: Which command lets you open an interactive shell inside a running pod named `debug-pod`?
    options: ["kubectl exec -it debug-pod -- /bin/sh", "kubectl attach -f debug-pod", "kubectl create shell debug-pod", "kubectl top debug-pod"]
    answer: 0
    explain: "`kubectl exec -it <pod> -- /bin/sh` launches a shell inside the container. `kubectl top` only reports CPU and memory usage."
    commandRef: kubectl-exec
  - id: q6
    type: mcq
    prompt: Which command forwards local port `8080` to port `80` on a pod named `web-0` for quick local debugging?
    options: ["kubectl port-forward pod/web-0 8080:80", "kubectl expose pod/web-0 8080:80", "kubectl scale pod/web-0 8080", "kubectl taint pod/web-0 8080:80"]
    answer: 0
    explain: "`kubectl port-forward` tunnels your local port directly to the pod through the API server. `kubectl scale` changes replica counts instead."
    commandRef: kubectl-port-forward
  - id: q7
    type: multi
    prompt: Which two commands help inspect cluster resource usage and recent rollout status?
    options:
      - "`kubectl top pods`"
      - "`kubectl rollout status deployment/web`"
      - "`kubectl drain deployment/web`"
      - "`kubectl delete deployment/web`"
    answer: [0, 1]
    explain: "`kubectl top` reads live CPU/memory metrics and `kubectl rollout status` tracks deployment progress. `drain` and `delete` disrupt workloads."
    commandRef: kubectl-rollout
  - id: q8
    type: fix
    prompt: Which command is wrong when scaling a deployment named `api` to `4` replicas?
    options: ["kubectl scale deployment/api --replicas=4", "kubectl scale deployment api --replicas=4", "kubectl scale api 4", "kubectl scale --replicas=4 deployment/api"]
    answer: 2
    explain: "`kubectl scale api 4` is missing both the resource type (`deployment/`) and the `--replicas=` flag. Always specify the resource kind and replica flag explicitly."
    commandRef: kubectl-scale
  - id: q9
    type: mcq
    prompt: Which command prints built-in schema documentation for Kubernetes resource fields such as `pod.spec.containers`?
    options: ["kubectl explain pod.spec.containers", "kubectl describe pod.spec.containers", "kubectl get explain", "kubectl config explain"]
    answer: 0
    explain: "`kubectl explain` queries the cluster OpenAPI schema for field descriptions. `kubectl describe` inspects a live object instance."
    commandRef: kubectl-explain
  - id: q10
    type: mcq
    prompt: Which command checks whether your current kubeconfig user is allowed to delete pods in namespace `prod`?
    options: ["kubectl auth can-i delete pods -n prod", "kubectl config can-i delete pods", "kubectl cordon prod", "kubectl label prod"]
    answer: 0
    explain: "`kubectl auth can-i` evaluates RBAC permissions directly against the API server. `kubectl cordon` marks a node unschedulable."
    commandRef: kubectl-auth
status: draft
---
