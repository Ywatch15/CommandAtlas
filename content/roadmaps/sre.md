---
title: Site Reliability Engineer
audience: senior
level: Advanced
estimatedWeeks: 18
icon: pulse
summary: Service levels, observability, incident response and capacity from the
  command line.
status: draft
outcomes:
  - You can isolate CPU, memory, and disk I/O bottlenecks quickly under incident
    pressure.
  - You can diagnose failing systemd services and Kubernetes pods with
    structured logs.
  - You can trace slow connections, DNS failures, and port conflicts end to end.
  - You can automate safe backups, rollbacks, and capacity hygiene.
milestones:
  - id: foundations
    title: Foundations
  - id: core
    title: Core
  - id: practitioner
    title: Practitioner
  - id: advanced
    title: Advanced
nodes:
  - id: uptime-load
    title: Triage load and pressure
    milestone: foundations
    minutes: 35
    requires: []
    summary: Read load averages and CPU wait states.
    why: Start incidents with high-level saturation signals.
    items:
      - type: command
        ref: uptime
        title: uptime
      - type: command
        ref: top
        title: top
      - type: command
        ref: htop
        title: htop
      - type: task
        ref: how-check-system-uptime-and-load
        title: check system uptime and load
  - id: mem-swap
    title: Memory and swap forensics
    milestone: foundations
    minutes: 35
    requires: []
    summary: Distinguish disk cache from real RAM pressure.
    why: False memory panics waste valuable triage time.
    items:
      - type: command
        ref: free
        title: free
      - type: command
        ref: vmstat
        title: vmstat
      - type: task
        ref: how-check-ram-and-swap-usage
        title: check ram and swap usage
      - type: task
        ref: how-check-if-system-is-swapping-heavily
        title: check if system is swapping heavily
  - id: disk-io
    title: Storage throughput and latency
    milestone: foundations
    minutes: 40
    requires:
      - uptime-load
    summary: Spot saturated disks and slow I/O queues.
    why: High I/O wait disguises itself as slow apps.
    items:
      - type: command
        ref: iostat
        title: iostat
      - type: command
        ref: sar
        title: sar
      - type: task
        ref: how-check-disk-io-bottlenecks
        title: check disk io bottlenecks
      - type: task
        ref: how-check-historical-cpu-memory-spikes
        title: check historical cpu memory spikes
  - id: proc-tree
    title: Process trees and groups
    milestone: core
    minutes: 40
    requires:
      - uptime-load
    summary: Trace runaway parents and orphan workers.
    why: Killing a child alone often triggers respawn loops.
    items:
      - type: command
        ref: ps
        title: ps
      - type: command
        ref: pstree
        title: pstree
      - type: command
        ref: pkill
        title: pkill
      - type: visual
        ref: kill-process-group
        title: kill process group
      - type: visual
        ref: pkill-parent-children
        title: pkill parent children
  - id: systemd-ops
    title: Service failure triage
    milestone: core
    minutes: 45
    requires:
      - proc-tree
    summary: Correlate unit states with journal logs.
    why: Read logs before restarting a flapping service.
    items:
      - type: command
        ref: systemctl
        title: systemctl
      - type: command
        ref: journalctl
        title: journalctl
      - type: task
        ref: how-read-systemd-service-logs
        title: read systemd service logs
      - type: workflow
        ref: investigate-service-failure
        title: investigate service failure
  - id: disk-full
    title: Disk capacity and ghost space
    milestone: core
    minutes: 45
    requires:
      - disk-io
    summary: Find full partitions and deleted open files.
    why: Log bursts and open unlinked files fill roots fast.
    items:
      - type: command
        ref: df
        title: df
      - type: command
        ref: du
        title: du
      - type: command
        ref: lsof
        title: lsof
      - type: task
        ref: how-fix-disk-full-but-du-shows-space
        title: fix disk full but du shows space
      - type: workflow
        ref: free-up-disk-space
        title: free up disk space
  - id: log-mining
    title: Mine structured and raw logs
    milestone: core
    minutes: 40
    requires:
      - systemd-ops
    summary: Filter errors and rank hottest endpoints.
    why: High-signal slicing beats scrolling megabytes.
    items:
      - type: command
        ref: grep
        title: grep
      - type: command
        ref: awk
        title: awk
      - type: command
        ref: jq
        title: jq
      - type: workflow
        ref: analyze-web-server-logs
        title: analyze web server logs
  - id: net-triage
    title: Sockets, DNS and latency
    milestone: practitioner
    minutes: 50
    requires:
      - proc-tree
    summary: Verify listening ports and hop-by-hop loss.
    why: Prove whether the network or app is at fault.
    items:
      - type: command
        ref: ss
        title: ss
      - type: command
        ref: dig
        title: dig
      - type: command
        ref: mtr
        title: mtr
      - type: command
        ref: curl
        title: curl
      - type: workflow
        ref: trace-a-slow-connection
        title: trace a slow connection
  - id: packets
    title: Syscalls and packet capture
    milestone: practitioner
    minutes: 60
    requires:
      - net-triage
    summary: Inspect silent failures and wire traffic.
    why: When logs lie, syscalls and packets show truth.
    items:
      - type: command
        ref: strace
        title: strace
      - type: command
        ref: tcpdump
        title: tcpdump
      - type: task
        ref: how-trace-why-program-fails-silently
        title: trace why program fails silently
      - type: workflow
        ref: capture-and-inspect-traffic
        title: capture and inspect traffic
  - id: docker-triage
    title: Container crash triage
    milestone: practitioner
    minutes: 50
    requires:
      - log-mining
    summary: Inspect exit codes, logs, and disk bloat.
    why: Ephemeral containers vanish without proper inspection.
    items:
      - type: command
        ref: docker-logs
        title: docker-logs
      - type: command
        ref: docker-inspect
        title: docker-inspect
      - type: command
        ref: docker-system-df
        title: docker-system-df
      - type: workflow
        ref: debug-a-crashing-container
        title: debug a crashing container
  - id: k8s-incidents
    title: Kubernetes incident response
    milestone: practitioner
    minutes: 60
    requires:
      - docker-triage
    summary: Diagnose OOMKilled, CrashLoop, and RBAC.
    why: Fast cluster triage keeps SLO budgets intact.
    items:
      - type: command
        ref: kubectl-describe
        title: kubectl-describe
      - type: command
        ref: kubectl-events
        title: kubectl-events
      - type: command
        ref: kubectl-top
        title: kubectl-top
      - type: error
        ref: err-k8s-oomkilled
        title: k8s oomkilled
      - type: workflow
        ref: troubleshoot-a-failing-pod
        title: troubleshoot a failing pod
  - id: safe-rollbacks
    title: Rollbacks and node drains
    milestone: advanced
    minutes: 55
    requires:
      - k8s-incidents
    summary: Revert bad releases and drain nodes safely.
    why: Fast safe rollback beats live hot-patching.
    items:
      - type: command
        ref: kubectl-rollout
        title: kubectl-rollout
      - type: command
        ref: kubectl-drain
        title: kubectl-drain
      - type: command
        ref: helm-rollback
        title: helm-rollback
      - type: workflow
        ref: roll-back-a-bad-kubernetes-deploy
        title: roll back a bad kubernetes deploy
  - id: kernel-oom
    title: Kernel limits and OOM killer
    milestone: advanced
    minutes: 50
    requires:
      - mem-swap
    summary: Check dmesg for OOM kills and disk errors.
    why: Kernel rings expose silent process terminations.
    items:
      - type: command
        ref: dmesg
        title: dmesg
      - type: command
        ref: fsck
        title: fsck
      - type: task
        ref: how-diagnose-oom-killer-and-kernel-errors
        title: diagnose oom killer and kernel errors
      - type: workflow
        ref: check-and-repair-a-filesystem
        title: check and repair a filesystem
  - id: sre-automation
    title: Resilient cron and backups
    milestone: advanced
    minutes: 45
    requires:
      - systemd-ops
    summary: Keep scheduled jobs and logs self-healing.
    why: Eliminate toil with verifiable automation.
    items:
      - type: command
        ref: crontab
        title: crontab
      - type: command
        ref: tar
        title: tar
      - type: workflow
        ref: schedule-a-recurring-backup
        title: schedule a recurring backup
      - type: workflow
        ref: archive-and-rotate-logs
        title: archive and rotate logs
---
