---
title: Backend Developer
audience: student
level: Beginner to practitioner
estimatedWeeks: 12
icon: server
summary: "The terminal skills every backend engineer reaches for: files, Git,
  HTTP, logs, containers and a first Kubernetes deploy."
status: draft
outcomes:
  - You can navigate, search and script from the shell without a GUI.
  - You can branch, merge and recover work in Git.
  - You can call and debug HTTP APIs from the terminal.
  - You can containerise a service and run it locally with Compose.
  - You can find why a process or port misbehaves.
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
  - id: shell-basics
    title: Move around the shell
    milestone: foundations
    minutes: 30
    requires: []
    summary: Navigate folders and list files with confidence.
    why: Every deploy, log and script starts with knowing where you are and what is
      there.
    items:
      - type: command
        ref: pwd
        title: pwd
      - type: command
        ref: ls
        title: ls
      - type: command
        ref: cd
        title: cd
      - type: task
        ref: how-check-current-directory-and-move
        title: Check current directory and move
      - type: task
        ref: how-list-files-including-hidden
        title: List files including hidden
      - type: practice
        ref: navigate-the-filesystem
        title: "Practice: filesystem drill"
  - id: files-text
    title: Read and search files
    milestone: foundations
    minutes: 45
    requires:
      - shell-basics
    summary: View, search and copy files without leaving the terminal.
    why: Most backend debugging is reading config and logs quickly.
    items:
      - type: command
        ref: cat
        title: cat
      - type: command
        ref: grep
        title: grep
      - type: command
        ref: less
        title: less
      - type: task
        ref: how-view-file-contents
        title: View file contents
      - type: task
        ref: how-search-text-inside-files
        title: Search text inside files
      - type: task
        ref: how-copy-files-and-folders
        title: Copy files and folders
  - id: perms
    title: Permissions and ownership
    milestone: foundations
    minutes: 40
    requires:
      - files-text
    summary: Understand rwx bits, owners and executable scripts.
    why: Permission errors are the most common reason a service will not start.
    items:
      - type: command
        ref: chmod
        title: chmod
      - type: command
        ref: chown
        title: chown
      - type: task
        ref: how-make-script-executable
        title: Make script executable
      - type: task
        ref: how-set-permissions-files-vs-folders
        title: Set permissions files vs folders
      - type: error
        ref: err-permission-denied
        title: Permission denied
      - type: visual
        ref: permission-bits
        title: Permission bits visualizer
  - id: env-vars
    title: Environment variables
    milestone: foundations
    minutes: 35
    requires:
      - shell-basics
    summary: Configure programs with env vars and PATH.
    why: Twelve-factor apps read their config from the environment.
    items:
      - type: command
        ref: env
        title: env
      - type: command
        ref: export
        title: export
      - type: task
        ref: how-set-and-check-environment-variables
        title: Set and check environment variables
      - type: task
        ref: how-use-default-value-for-empty-variable
        title: Use default value for empty variable
      - type: task
        ref: how-add-folder-to-path-permanently
        title: Add folder to path permanently
  - id: git-basics
    title: "Git: save your work"
    milestone: core
    minutes: 60
    requires:
      - files-text
    summary: Init, stage, commit and inspect history.
    why: Version control is the shared language of every engineering team.
    items:
      - type: command
        ref: git-init
        title: git init
      - type: command
        ref: git-add
        title: git add
      - type: command
        ref: git-commit
        title: git commit
      - type: command
        ref: git-status
        title: git status
      - type: command
        ref: git-log
        title: git log
      - type: workflow
        ref: start-a-project-and-push-to-github
        title: Start a project and push to github
  - id: git-branching
    title: Branches and merging
    milestone: core
    minutes: 60
    requires:
      - git-basics
    summary: Work on features in isolation and merge them safely.
    why: Branching lets you ship in small, reviewable pieces.
    items:
      - type: command
        ref: git-branch
        title: git branch
      - type: command
        ref: git-switch
        title: git switch
      - type: command
        ref: git-merge
        title: git merge
      - type: task
        ref: how-create-and-switch-branch
        title: Create and switch branch
      - type: task
        ref: how-merge-feature-into-main
        title: Merge feature into main
      - type: error
        ref: err-git-merge-conflict
        title: Git merge conflict
      - type: workflow
        ref: feature-branch-workflow
        title: Feature branch workflow
  - id: pipes
    title: Pipes and redirection
    milestone: core
    minutes: 45
    requires:
      - files-text
    summary: Chain small tools into powerful one-liners.
    why: Pipelines turn raw output into answers without writing code.
    items:
      - type: command
        ref: sort
        title: sort
      - type: command
        ref: uniq
        title: uniq
      - type: command
        ref: tee
        title: tee
      - type: command
        ref: xargs
        title: xargs
      - type: task
        ref: how-redirect-output-and-errors-to-file
        title: Redirect output and errors to file
      - type: task
        ref: how-save-output-and-see-it-on-screen
        title: Save output and see it on screen
      - type: visual
        ref: pipe-flow
        title: Pipe flow visualizer
  - id: scripting
    title: Safe shell scripts
    milestone: core
    minutes: 75
    requires:
      - pipes
      - env-vars
    summary: Write scripts that take arguments and fail loudly.
    why: Small scripts glue builds, tests and deploys together.
    items:
      - type: command
        ref: bash
        title: bash
      - type: task
        ref: how-make-bash-script-stop-on-error
        title: Make bash script stop on error
      - type: task
        ref: how-pass-arguments-into-shell-script
        title: Pass arguments into shell script
      - type: task
        ref: how-check-exit-code-of-last-command
        title: Check exit code of last command
      - type: error
        ref: err-bash-unbound-variable
        title: Bash unbound variable
      - type: workflow
        ref: write-a-safe-backup-script
        title: Write a safe backup script
  - id: http-apis
    title: Talk to APIs with curl
    milestone: core
    minutes: 50
    requires:
      - pipes
    summary: Call endpoints, read headers and parse JSON.
    why: You will test and debug HTTP services every day.
    items:
      - type: command
        ref: curl
        title: curl
      - type: command
        ref: jq
        title: jq
      - type: task
        ref: how-download-file-or-test-api-with-curl
        title: Download file or test api with curl
      - type: task
        ref: how-inspect-http-response-headers-and-redirects
        title: Inspect http response headers and redirects
      - type: error
        ref: err-net-connection-refused
        title: Net connection refused
      - type: workflow
        ref: test-an-api-from-the-terminal
        title: Test an api from the terminal
  - id: processes-ports
    title: Processes and ports
    milestone: practitioner
    minutes: 50
    requires:
      - env-vars
      - perms
    summary: See what is running and what owns a port.
    why: '"Address already in use" is a rite of passage for backend work.'
    items:
      - type: command
        ref: ps
        title: ps
      - type: command
        ref: top
        title: top
      - type: command
        ref: kill
        title: kill
      - type: command
        ref: ss
        title: ss
      - type: task
        ref: how-find-what-is-using-a-port
        title: Find what is using a port
      - type: error
        ref: err-address-already-in-use
        title: Address already in use
      - type: workflow
        ref: find-what-uses-a-port
        title: Find what uses a port
  - id: logs
    title: Logs and live tailing
    milestone: practitioner
    minutes: 45
    requires:
      - pipes
      - processes-ports
    summary: Follow service logs and filter the signal.
    why: Logs are the first place production tells you what went wrong.
    items:
      - type: command
        ref: tail
        title: tail
      - type: command
        ref: journalctl
        title: journalctl
      - type: task
        ref: how-watch-live-log-file
        title: Watch live log file
      - type: task
        ref: how-read-systemd-service-logs
        title: Read systemd service logs
      - type: workflow
        ref: analyze-web-server-logs
        title: Analyze web server logs
      - type: workflow
        ref: watch-live-logs
        title: Watch live logs
  - id: ssh
    title: SSH and remote access
    milestone: practitioner
    minutes: 45
    requires:
      - perms
    summary: Connect to servers with keys instead of passwords.
    why: Servers are remote; SSH is the door.
    items:
      - type: command
        ref: ssh
        title: ssh
      - type: command
        ref: ssh-keygen
        title: ssh-keygen
      - type: task
        ref: how-generate-ssh-key-pair
        title: Generate ssh key pair
      - type: task
        ref: how-connect-to-remote-computer-over-ssh
        title: Connect to remote computer over ssh
      - type: error
        ref: err-ssh-permission-denied-publickey
        title: Ssh permission denied publickey
      - type: workflow
        ref: set-up-passwordless-ssh
        title: Set up passwordless ssh
  - id: docker-basics
    title: Run containers
    milestone: practitioner
    minutes: 60
    requires:
      - processes-ports
      - env-vars
    summary: Start, inspect and read logs from containers.
    why: Containers make your local setup match production.
    items:
      - type: command
        ref: docker-run
        title: docker run
      - type: command
        ref: docker-ps
        title: docker ps
      - type: command
        ref: docker-logs
        title: docker logs
      - type: task
        ref: how-run-container-in-background
        title: Run container in background
      - type: task
        ref: how-pass-environment-variables-to-container
        title: Pass environment variables to container
      - type: error
        ref: err-docker-port-already-allocated
        title: Docker port already allocated
  - id: docker-images
    title: Build and ship images
    milestone: practitioner
    minutes: 70
    requires:
      - docker-basics
    summary: Write a Dockerfile, tag it and run a local stack.
    why: Images are the unit you deploy.
    items:
      - type: command
        ref: docker-build
        title: docker build
      - type: command
        ref: docker-compose
        title: docker compose
      - type: task
        ref: how-build-image-from-dockerfile
        title: Build image from dockerfile
      - type: task
        ref: how-tag-and-push-image-to-registry
        title: Tag and push image to registry
      - type: workflow
        ref: containerize-and-run-an-app
        title: Containerize and run an app
      - type: workflow
        ref: run-a-local-stack-with-compose
        title: Run a local stack with compose
      - type: builder
        ref: dockerfile-builder
        title: Dockerfile builder
  - id: git-recovery
    title: Recover from Git mistakes
    milestone: advanced
    minutes: 55
    requires:
      - git-branching
    summary: Find lost commits and hunt down regressions.
    why: Knowing you can undo anything makes you faster and braver.
    items:
      - type: command
        ref: git-reflog
        title: git reflog
      - type: command
        ref: git-bisect
        title: git bisect
      - type: task
        ref: how-recover-lost-commits-after-reset
        title: Recover lost commits after reset
      - type: task
        ref: how-find-commit-that-introduced-bug
        title: Find commit that introduced bug
      - type: workflow
        ref: undo-git-mistakes
        title: Undo git mistakes
      - type: workflow
        ref: find-the-commit-that-broke-it
        title: Find the commit that broke it
  - id: debug-prod
    title: Debug a misbehaving service
    milestone: advanced
    minutes: 70
    requires:
      - logs
      - docker-images
    summary: Trace system calls, open files and container crashes.
    why: When logs are silent, system-level tools show the truth.
    items:
      - type: command
        ref: strace
        title: strace
      - type: command
        ref: lsof
        title: lsof
      - type: task
        ref: how-trace-why-program-fails-silently
        title: Trace why program fails silently
      - type: task
        ref: how-diagnose-container-oom-killed-exit-137
        title: Diagnose container oom killed exit 137
      - type: workflow
        ref: troubleshoot-slow-server
        title: Troubleshoot slow server
      - type: workflow
        ref: debug-a-crashing-container
        title: Debug a crashing container
  - id: automation
    title: Schedule and automate
    milestone: advanced
    minutes: 50
    requires:
      - scripting
      - ssh
    summary: Run jobs on a schedule and in parallel.
    why: Backups, cleanups and reports should not depend on memory.
    items:
      - type: command
        ref: cron
        title: cron
      - type: command
        ref: make
        title: make
      - type: task
        ref: how-schedule-recurring-job-with-cron
        title: Schedule recurring job with cron
      - type: task
        ref: how-run-commands-in-parallel-in-bash
        title: Run commands in parallel in bash
      - type: workflow
        ref: schedule-a-recurring-backup
        title: Schedule a recurring backup
      - type: builder
        ref: cron-expression
        title: Cron expression builder
  - id: ship-k8s
    title: Deploy to Kubernetes
    milestone: advanced
    minutes: 80
    requires:
      - docker-images
      - logs
    summary: Apply manifests, read pod logs and roll back.
    why: Many teams deploy backends onto a cluster; you should read it fluently.
    items:
      - type: command
        ref: kubectl-get
        title: kubectl get
      - type: command
        ref: kubectl-apply
        title: kubectl apply
      - type: command
        ref: kubectl-logs
        title: kubectl logs
      - type: error
        ref: err-k8s-crashloopbackoff
        title: K8s crashloopbackoff
      - type: workflow
        ref: deploy-an-app-to-kubernetes
        title: Deploy an app to kubernetes
      - type: workflow
        ref: roll-back-a-bad-kubernetes-deploy
        title: Roll back a bad kubernetes deploy
---
