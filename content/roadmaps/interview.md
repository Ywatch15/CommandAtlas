---
title: Interview Prep
audience: professional
level: All levels
estimatedWeeks: 5
icon: chat
summary: Command-line questions, debugging scenarios and whiteboard-free practice.
status: draft
outcomes:
  - You can answer core Linux filesystem, permission, and process questions
    concisely.
  - You can build text-processing pipelines on the spot with grep, awk, sed, and
    sort.
  - You can explain Git recovery, merge vs rebase, and container debugging
    clearly.
  - You can walk through structured incident triage for slow servers and port
    conflicts.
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
  - id: iv-linux-nav
    title: Filesystem & inode basics
    milestone: foundations
    minutes: 30
    requires: []
    summary: Review navigation, find, and disk space checks.
    why: Every systems interview starts with Linux basics.
    items:
      - type: command
        ref: find
        title: find
      - type: command
        ref: df
        title: df
      - type: command
        ref: du
        title: du
      - type: task
        ref: how-find-files-by-name
        title: find files by name
  - id: iv-perms
    title: Permissions & chmod Q&A
    milestone: foundations
    minutes: 30
    requires: []
    summary: Explain rwx, umask, setuid, and why not 777.
    why: Interviewers love numeric vs symbolic mode questions.
    items:
      - type: command
        ref: chmod
        title: chmod
      - type: command
        ref: chown
        title: chown
      - type: command
        ref: umask
        title: umask
      - type: visual
        ref: chmod-755
        title: chmod 755
  - id: iv-text
    title: Text pipeline drills
    milestone: foundations
    minutes: 40
    requires:
      - iv-linux-nav
    summary: Master grep, awk, sed, cut, sort, and uniq.
    why: Live log-parsing prompts appear in most SRE loops.
    items:
      - type: command
        ref: grep
        title: grep
      - type: command
        ref: awk
        title: awk
      - type: command
        ref: sed
        title: sed
      - type: command
        ref: sort
        title: sort
      - type: command
        ref: uniq
        title: uniq
  - id: iv-proc
    title: Processes, signals & zombies
    milestone: core
    minutes: 40
    requires:
      - iv-linux-nav
    summary: Contrast SIGTERM vs SIGKILL and process groups.
    why: Signals and orphan handling test real depth.
    items:
      - type: command
        ref: ps
        title: ps
      - type: command
        ref: kill
        title: kill
      - type: command
        ref: pstree
        title: pstree
      - type: visual
        ref: kill-process-group
        title: kill process group
      - type: visual
        ref: zombie-process-reap
        title: zombie process reap
  - id: iv-ports
    title: Ports and address in use
    milestone: core
    minutes: 35
    requires:
      - iv-proc
    summary: Find owning PIDs fast with ss and lsof.
    why: Classic practical debugging prompt in backend rounds.
    items:
      - type: command
        ref: ss
        title: ss
      - type: command
        ref: lsof
        title: lsof
      - type: error
        ref: err-address-already-in-use
        title: address already in use
      - type: workflow
        ref: find-what-uses-a-port
        title: find what uses a port
  - id: iv-logs
    title: Log analysis scenarios
    milestone: core
    minutes: 35
    requires:
      - iv-text
    summary: Slice live logs and diagnose service crashes.
    why: Show structured triage instead of guessing.
    items:
      - type: command
        ref: tail
        title: tail
      - type: command
        ref: journalctl
        title: journalctl
      - type: command
        ref: systemctl
        title: systemctl
      - type: workflow
        ref: analyze-web-server-logs
        title: analyze web server logs
  - id: iv-git-core
    title: Git merge vs rebase
    milestone: core
    minutes: 35
    requires:
      - iv-linux-nav
    summary: Explain branch workflows and conflict fixes.
    why: Every engineering team checks Git fluency.
    items:
      - type: command
        ref: git-merge
        title: git-merge
      - type: command
        ref: git-rebase
        title: git-rebase
      - type: visual
        ref: merge-no-ff
        title: merge no ff
      - type: visual
        ref: rebase-onto-main
        title: rebase onto main
  - id: iv-git-rescue
    title: Git rescue & bisect
    milestone: practitioner
    minutes: 40
    requires:
      - iv-git-core
    summary: Recover lost commits and pinpoint regressions.
    why: Bonus signal when you know reflog and bisect.
    items:
      - type: command
        ref: git-reflog
        title: git-reflog
      - type: command
        ref: git-bisect
        title: git-bisect
      - type: workflow
        ref: undo-git-mistakes
        title: undo git mistakes
      - type: workflow
        ref: find-the-commit-that-broke-it
        title: find the commit that broke it
  - id: iv-net
    title: DNS, curl and TLS debugging
    milestone: practitioner
    minutes: 40
    requires:
      - iv-ports
    summary: Walk through a failing HTTPS request step by step.
    why: Systematic OSI-layer debugging impresses panels.
    items:
      - type: command
        ref: dig
        title: dig
      - type: command
        ref: curl
        title: curl
      - type: command
        ref: openssl
        title: openssl
      - type: command
        ref: mtr
        title: mtr
  - id: iv-ssh
    title: SSH keys and tunneling
    milestone: practitioner
    minutes: 35
    requires:
      - iv-perms
    summary: Explain key auth failures and -L/-R/-D forwards.
    why: Common security and remote-ops interview topic.
    items:
      - type: command
        ref: ssh
        title: ssh
      - type: command
        ref: ssh-keygen
        title: ssh-keygen
      - type: error
        ref: err-ssh-permission-denied-publickey
        title: ssh permission denied publickey
      - type: workflow
        ref: set-up-passwordless-ssh
        title: set up passwordless ssh
  - id: iv-docker
    title: Docker runtime debugging
    milestone: practitioner
    minutes: 40
    requires:
      - iv-logs
    summary: Explain layers, exec, logs, and port conflicts.
    why: Container fundamentals are baseline for backend/ops.
    items:
      - type: command
        ref: docker-run
        title: docker-run
      - type: command
        ref: docker-exec
        title: docker-exec
      - type: command
        ref: docker-logs
        title: docker-logs
      - type: error
        ref: err-docker-port-already-allocated
        title: docker port already allocated
  - id: iv-k8s
    title: Kubernetes pod failures
    milestone: advanced
    minutes: 45
    requires:
      - iv-docker
    summary: Walk through CrashLoopBackOff and OOMKilled.
    why: Cluster troubleshooting differentiates senior hires.
    items:
      - type: command
        ref: kubectl-describe
        title: kubectl-describe
      - type: command
        ref: kubectl-logs
        title: kubectl-logs
      - type: error
        ref: err-k8s-crashloopbackoff
        title: k8s crashloopbackoff
      - type: error
        ref: err-k8s-oomkilled
        title: k8s oomkilled
  - id: iv-perf
    title: Slow server walkthrough
    milestone: advanced
    minutes: 45
    requires:
      - iv-proc
      - iv-ports
    summary: Use uptime, top, free, vmstat, and iostat.
    why: Classic open-ended incident question for SRE/DevOps.
    items:
      - type: command
        ref: uptime
        title: uptime
      - type: command
        ref: free
        title: free
      - type: command
        ref: vmstat
        title: vmstat
      - type: command
        ref: iostat
        title: iostat
      - type: workflow
        ref: troubleshoot-slow-server
        title: troubleshoot slow server
  - id: iv-deep
    title: Strace & filesystem recovery
    milestone: advanced
    minutes: 45
    requires:
      - iv-perf
    summary: Explain deleted open files and read-only mounts.
    why: Deep kernel knowledge closes senior loops strongly.
    items:
      - type: command
        ref: strace
        title: strace
      - type: command
        ref: fsck
        title: fsck
      - type: error
        ref: err-fs-read-only-file-system
        title: fs read only file system
      - type: task
        ref: how-fix-disk-full-but-du-shows-space
        title: fix disk full but du shows space
---
