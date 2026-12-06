export const troubleshootAFailingPod = {
  engine: 'decision-tree',
  slug: 'troubleshoot-a-failing-pod',
  title: 'Troubleshoot a Failing Pod',
  subtitle: 'Branch by pod status to isolate scheduling, image, crash, or OOM root causes.',
  category: 'kubernetes',
  nodes: [
    {
      id: 'get-pods',
      level: 0,
      label: 'Check Pod Status & Restarts',
      sublabel: 'kubectl get pods -o wide',
      risk: 'safe',
      command: 'kubectl get pods -o wide',
      output:
        'NAME                     READY   STATUS             RESTARTS        AGE   IP            NODE\nmyapp-6d9f8c7b4-xk2pq    0/1     CrashLoopBackOff   5 (38s ago)     4m    10.244.2.19   worker-02\nmyapp-6d9f8c7b4-m9v4t    0/1     Pending            0               4m    <none>        <none>\nmyapp-6d9f8c7b4-p3q8w    0/1     ImagePullBackOff   0               4m    10.244.1.14   worker-01',
      explanation:
        'Start by reading the exact pod phase, READY ratio, and restart count to separate pre-start failures (Pending, ImagePullBackOff) from runtime crashes (CrashLoopBackOff).',
      whatToLookFor:
        'NODE = <none> means the scheduler could not place the pod; RESTARTS > 0 with CrashLoopBackOff means the container started and exited; 0/1 Running points to a failing readinessProbe.',
    },
    {
      id: 'describe-pending',
      level: 1,
      parentId: 'get-pods',
      branchCondition: 'Pending / ImagePullBackOff',
      label: 'Inspect Cluster Events',
      sublabel: 'kubectl describe pod',
      risk: 'safe',
      command: 'kubectl describe pod myapp-6d9f8c7b4-m9v4t',
      output:
        'Status:         Pending\nConditions:\n  Type           Status  Reason            Message\n  PodScheduled   False   Unschedulable     0/3 nodes are available: 3 Insufficient memory.\nEvents:\n  Type     Reason            Age   From               Message\n  ----     ------            ----  ----               -------\n  Warning  FailedScheduling  3m    default-scheduler  0/3 nodes are available: 3 Insufficient memory.\n  Warning  Failed            1m    kubelet            Failed to pull image "ghcr.io/org/myapp:v2.4": manifest unknown',
      explanation:
        'When a container has not started yet, logs are completely empty. The bottom Events table in describe reveals scheduler capacity limits, missing imagePullSecrets, or bad image tags.',
      whatToLookFor:
        'Scan the bottom Events table for FailedScheduling (CPU/RAM/taint mismatch), FailedMount (missing Secret/ConfigMap/PVC), or ErrImagePull (wrong tag or missing registry auth).',
    },
    {
      id: 'logs-previous',
      level: 1,
      parentId: 'get-pods',
      branchCondition: 'CrashLoopBackOff',
      label: 'Read Previous Crash Logs',
      sublabel: 'kubectl logs --previous',
      risk: 'safe',
      command: 'kubectl logs myapp-6d9f8c7b4-xk2pq --previous --tail=80',
      output:
        '2026-12-06T16:10:01.114Z INFO  Starting billing-api v2.4.1 (node 20.11)\n2026-12-06T16:10:01.302Z INFO  Loading config from /etc/myapp/config.yaml\n2026-12-06T16:10:01.318Z FATAL Missing required env var DATABASE_URL\n    at validateConfig (/app/dist/config.js:14:11)\n    at main (/app/dist/server.js:9:5)\nexit status 1',
      explanation:
        'Passing --previous fetches stderr from the container instance that just died instead of the brand-new restarting container.',
      whatToLookFor:
        'Look at the final 5 lines before exit: missing env vars, ECONNREFUSED to a dependency, EACCES on a mounted volume, or an unhandled stack trace.',
    },
    {
      id: 'check-oom',
      level: 1,
      parentId: 'get-pods',
      branchCondition: 'Exit Code 137 / Silent Kill',
      label: 'Check OOMKilled & Limits',
      sublabel: 'kubectl top pod',
      risk: 'safe',
      command:
        'kubectl top pod myapp-6d9f8c7b4-xk2pq --containers && kubectl describe pod myapp-6d9f8c7b4-xk2pq | grep -A 6 "Last State"',
      output:
        'POD                     NAME    CPU(cores)   MEMORY(bytes)\nmyapp-6d9f8c7b4-xk2pq   myapp   145m         508Mi\n    Last State:     Terminated\n      Reason:       OOMKilled\n      Exit Code:    137\n      Finished:     Sun, 06 Dec 2026 16:09:58 +0000',
      explanation:
        'If describe shows Last State: Terminated (Reason: OOMKilled, Exit Code: 137), compare live memory usage against the container memory limit in the Deployment spec.',
      whatToLookFor:
        'MEMORY(bytes) climbing right up to the configured limit (e.g., 508Mi / 512Mi) alongside Exit Code: 137 proves the kernel cgroup OOM killer terminated the container.',
    },
    {
      id: 'exec-debug',
      level: 2,
      parentId: 'logs-previous',
      branchCondition: 'Running but Failing Probes',
      label: 'Inspect Inside Container',
      sublabel: 'kubectl exec -it -- sh',
      risk: 'caution',
      command: 'kubectl exec -it myapp-6d9f8c7b4-xk2pq -- sh',
      output:
        '/app $ ls -la /etc/myapp\n-rw-r--r-- 1 root root 412 Dec  6 16:05 config.yaml\n/app $ env | grep -E "PORT|DATABASE_URL"\nPORT=8080\n/app $ nc -vz -w 2 postgres.default.svc.cluster.local 5432\npostgres.default.svc.cluster.local (10.96.42.18:5432) open',
      explanation:
        'Attach an interactive shell to verify mounted ConfigMaps, environment variables, and DNS connectivity from inside the pod network namespace.',
      whatToLookFor:
        'Confirm the app listens on 0.0.0.0 (not 127.0.0.1), expected Secrets are mounted, and internal Service DNS names resolve and accept TCP connections.',
    },
    {
      id: 'rollout-undo',
      level: 2,
      parentId: 'check-oom',
      branchCondition: 'Production Impacting',
      label: 'Roll Back Bad Release',
      sublabel: 'kubectl rollout undo',
      risk: 'destructive',
      command:
        'kubectl rollout history deployment/myapp && kubectl rollout undo deployment/myapp && kubectl rollout status deployment/myapp --timeout=120s',
      output:
        'REVISION  CHANGE-CAUSE\n3         Release v2.3.9\n4         Release v2.4.1 (OOM regression)\ndeployment.apps/myapp rolled back\nWaiting for deployment "myapp" rollout to finish: 2 of 3 updated replicas are available...\ndeployment "myapp" successfully rolled out',
      explanation:
        'Restore the last healthy ReplicaSet immediately to stop customer impact before investigating memory leaks or bad configs offline.',
      whatToLookFor:
        'Confirm "successfully rolled out" appears and kubectl get pods shows all replicas 1/1 Running with 0 new restarts.',
      warning:
        'Check kubectl rollout history deployment/myapp first so you do not roll back into an older broken revision. If using GitOps, revert the commit in Git too.',
    },
  ],
};
