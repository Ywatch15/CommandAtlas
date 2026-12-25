---
title: DevOps Engineer
audience: senior
level: Intermediate to advanced
estimatedWeeks: 16
icon: loop
summary: "Automation end to end: scripting, SSH, containers, Kubernetes,
  Terraform, Ansible, Helm and incident triage."
status: draft
outcomes:
  - You can automate server work with safe Bash and Ansible.
  - You can build, ship and debug container images.
  - You can deploy and roll back workloads on Kubernetes.
  - You can provision cloud infrastructure with Terraform.
  - You can triage a slow or failing system with evidence.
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
  - id: linux-nav
    title: Linux navigation
    milestone: foundations
    minutes: 30
    requires: []
    summary: Find your way around and read the manual.
    why: Fluent navigation is the base of every ops task.
    items:
      - type: command
        ref: ls
        title: ls
      - type: command
        ref: find
        title: find
      - type: command
        ref: mkdir
        title: mkdir
      - type: task
        ref: how-find-files-by-name
        title: Find files by name
      - type: task
        ref: how-read-command-manual-help
        title: Read command manual help
      - type: practice
        ref: navigate-the-filesystem
        title: "Practice: filesystem drill"
  - id: text-pipes
    title: Text and pipelines
    milestone: foundations
    minutes: 45
    requires:
      - linux-nav
    summary: Filter and rewrite text with grep, awk and sed.
    why: Config, logs and CI output are all text.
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
      - type: task
        ref: how-redirect-output-and-errors-to-file
        title: Redirect output and errors to file
      - type: task
        ref: how-find-and-replace-text-in-files
        title: Find and replace text in files
      - type: visual
        ref: pipe-flow
        title: Pipe flow visualizer
  - id: perms-sudo
    title: Users, permissions and sudo
    milestone: foundations
    minutes: 45
    requires:
      - linux-nav
    summary: Grant the least privilege that works.
    why: Least privilege keeps automation safe.
    items:
      - type: command
        ref: chmod
        title: chmod
      - type: command
        ref: sudo
        title: sudo
      - type: task
        ref: how-grant-user-sudo-for-one-command
        title: Grant user sudo for one command
      - type: task
        ref: how-configure-passwordless-sudo-safely
        title: Configure passwordless sudo safely
      - type: error
        ref: err-perm-sudo-not-in-sudoers
        title: Perm sudo not in sudoers
      - type: workflow
        ref: grant-limited-admin-access
        title: Grant limited admin access
  - id: bash-scripts
    title: Reliable Bash
    milestone: foundations
    minutes: 70
    requires:
      - text-pipes
    summary: Scripts that stop on error and clean up after themselves.
    why: Glue code is where outages hide.
    items:
      - type: command
        ref: bash
        title: bash
      - type: task
        ref: how-make-bash-script-stop-on-error
        title: Make bash script stop on error
      - type: task
        ref: how-clean-up-temp-files-on-script-exit
        title: Clean up temp files on script exit
      - type: task
        ref: how-debug-bash-script-line-by-line
        title: Debug bash script line by line
      - type: error
        ref: err-bash-syntax-error-unexpected-token
        title: Bash syntax error unexpected token
      - type: workflow
        ref: write-a-safe-backup-script
        title: Write a safe backup script
  - id: git-flow
    title: Git team workflow
    milestone: core
    minutes: 55
    requires:
      - text-pipes
    summary: Branch, rebase and keep feature branches current.
    why: Pipelines trigger from Git; clean history makes rollbacks simple.
    items:
      - type: command
        ref: git-commit
        title: git commit
      - type: command
        ref: git-branch
        title: git branch
      - type: command
        ref: git-rebase
        title: git rebase
      - type: task
        ref: how-update-feature-branch-from-main
        title: Update feature branch from main
      - type: error
        ref: err-git-failed-to-push-some-refs
        title: Git failed to push some refs
      - type: workflow
        ref: feature-branch-workflow
        title: Feature branch workflow
  - id: ssh-remote
    title: SSH keys and tunnels
    milestone: core
    minutes: 50
    requires:
      - perms-sudo
    summary: Passwordless login, config files and secure transfers.
    why: Every server and CI runner is reached over SSH.
    items:
      - type: command
        ref: ssh
        title: ssh
      - type: command
        ref: scp
        title: scp
      - type: command
        ref: ssh-keygen
        title: ssh-keygen
      - type: task
        ref: how-set-up-passwordless-ssh-login
        title: Set up passwordless ssh login
      - type: task
        ref: how-save-ssh-shortcuts-in-config-file
        title: Save ssh shortcuts in config file
      - type: workflow
        ref: secure-ssh-server
        title: Secure ssh server
  - id: systemd-services
    title: Services with systemd
    milestone: core
    minutes: 50
    requires:
      - perms-sudo
    summary: Start, restart and read the logs of services.
    why: Most workloads on a VM are systemd units.
    items:
      - type: command
        ref: systemctl
        title: systemctl
      - type: command
        ref: journalctl
        title: journalctl
      - type: task
        ref: how-check-and-restart-systemd-service
        title: Check and restart systemd service
      - type: task
        ref: how-read-systemd-service-logs
        title: Read systemd service logs
      - type: workflow
        ref: investigate-service-failure
        title: Investigate service failure
  - id: net-basics
    title: Networking essentials
    milestone: core
    minutes: 55
    requires:
      - linux-nav
    summary: Test reachability, DNS and open ports.
    why: '"It is the network" is sometimes true; prove it quickly.'
    items:
      - type: command
        ref: ip
        title: ip
      - type: command
        ref: ss
        title: ss
      - type: command
        ref: ping
        title: ping
      - type: command
        ref: dig
        title: dig
      - type: task
        ref: how-test-if-website-or-server-is-reachable
        title: Test if website or server is reachable
      - type: task
        ref: how-lookup-dns-records
        title: Lookup dns records
      - type: workflow
        ref: diagnose-no-internet
        title: Diagnose no internet
  - id: docker-run
    title: Containers in practice
    milestone: core
    minutes: 60
    requires:
      - bash-scripts
    summary: Run, exec into and read logs from containers.
    why: Containers are the packaging format for modern delivery.
    items:
      - type: command
        ref: docker-run
        title: docker run
      - type: command
        ref: docker-exec
        title: docker exec
      - type: command
        ref: docker-logs
        title: docker logs
      - type: task
        ref: how-open-shell-inside-running-container
        title: Open shell inside running container
      - type: task
        ref: how-view-and-follow-container-logs
        title: View and follow container logs
      - type: error
        ref: err-docker-daemon-not-running
        title: Docker daemon not running
  - id: docker-build
    title: Build images properly
    milestone: practitioner
    minutes: 65
    requires:
      - docker-run
    summary: Dockerfiles, build secrets and registries.
    why: Good images are small, reproducible and leak nothing.
    items:
      - type: command
        ref: docker-build
        title: docker build
      - type: task
        ref: how-build-image-from-dockerfile
        title: Build image from dockerfile
      - type: task
        ref: how-pass-build-secrets-without-leaking-layers
        title: Pass build secrets without leaking layers
      - type: task
        ref: how-tag-and-push-image-to-registry
        title: Tag and push image to registry
      - type: workflow
        ref: containerize-and-run-an-app
        title: Containerize and run an app
      - type: visual
        ref: docker-layers
        title: Image layers visualizer
  - id: compose
    title: Multi-container stacks
    milestone: practitioner
    minutes: 55
    requires:
      - docker-build
    summary: Run an app with its database using Compose.
    why: Compose is the fastest way to reproduce an environment.
    items:
      - type: command
        ref: docker-compose
        title: docker compose
      - type: task
        ref: how-start-multi-container-app-with-compose
        title: Start multi container app with compose
      - type: task
        ref: how-run-one-off-command-in-compose-service
        title: Run one off command in compose service
      - type: workflow
        ref: run-a-local-stack-with-compose
        title: Run a local stack with compose
      - type: workflow
        ref: clean-up-docker-disk-space
        title: Clean up docker disk space
  - id: k8s-basics
    title: Kubernetes fundamentals
    milestone: practitioner
    minutes: 80
    requires:
      - docker-build
      - net-basics
    summary: Inspect, apply and read pods.
    why: Kubernetes is where most production containers end up.
    items:
      - type: command
        ref: kubectl-get
        title: kubectl get
      - type: command
        ref: kubectl-describe
        title: kubectl describe
      - type: command
        ref: kubectl-apply
        title: kubectl apply
      - type: command
        ref: kubectl-logs
        title: kubectl logs
      - type: error
        ref: err-k8s-imagepullbackoff
        title: K8s imagepullbackoff
      - type: workflow
        ref: deploy-an-app-to-kubernetes
        title: Deploy an app to kubernetes
      - type: visual
        ref: k8s-pod-lifecycle
        title: Pod lifecycle visualizer
  - id: k8s-debug
    title: Debug failing pods
    milestone: practitioner
    minutes: 70
    requires:
      - k8s-basics
    summary: Read events, exec into pods and spot OOM kills.
    why: Fast triage shortens incidents.
    items:
      - type: command
        ref: kubectl-exec
        title: kubectl exec
      - type: command
        ref: kubectl-events
        title: kubectl events
      - type: command
        ref: kubectl-top
        title: kubectl top
      - type: error
        ref: err-k8s-crashloopbackoff
        title: K8s crashloopbackoff
      - type: error
        ref: err-k8s-oomkilled
        title: K8s oomkilled
      - type: workflow
        ref: troubleshoot-a-failing-pod
        title: Troubleshoot a failing pod
  - id: terraform
    title: Infrastructure as code
    milestone: practitioner
    minutes: 75
    requires:
      - git-flow
      - ssh-remote
    summary: Plan, apply and inspect Terraform state.
    why: Reviewable infrastructure is repeatable infrastructure.
    items:
      - type: command
        ref: terraform-init
        title: terraform init
      - type: command
        ref: terraform-plan
        title: terraform plan
      - type: command
        ref: terraform-apply
        title: terraform apply
      - type: command
        ref: terraform-state-list
        title: terraform state-list
      - type: workflow
        ref: provision-infrastructure-with-terraform
        title: Provision infrastructure with terraform
      - type: builder
        ref: terraform-plan-reader
        title: Terraform plan reader
  - id: ansible
    title: Configuration with Ansible
    milestone: advanced
    minutes: 70
    requires:
      - ssh-remote
      - bash-scripts
    summary: Configure fleets with playbooks and vault.
    why: Configuration drift disappears when machines are described, not
      hand-edited.
    items:
      - type: command
        ref: ansible
        title: ansible
      - type: command
        ref: ansible-playbook
        title: ansible playbook
      - type: command
        ref: ansible-vault
        title: ansible vault
      - type: workflow
        ref: configure-servers-with-ansible
        title: Configure servers with ansible
      - type: practice
        ref: write-a-playbook
        title: "Practice: write a playbook"
  - id: helm-release
    title: Releases with Helm
    milestone: advanced
    minutes: 65
    requires:
      - k8s-basics
    summary: Install, upgrade and roll back charts.
    why: Helm packages releases and makes rollbacks one command.
    items:
      - type: command
        ref: helm-install
        title: helm install
      - type: command
        ref: helm-upgrade
        title: helm upgrade
      - type: command
        ref: helm-rollback
        title: helm rollback
      - type: workflow
        ref: release-with-helm
        title: Release with helm
      - type: workflow
        ref: roll-back-a-bad-kubernetes-deploy
        title: Roll back a bad kubernetes deploy
  - id: cloud-cli
    title: Cloud CLI essentials
    milestone: advanced
    minutes: 70
    requires:
      - terraform
      - k8s-basics
    summary: Check identity, sync storage and connect kubectl.
    why: Cloud consoles do not automate; CLIs do.
    items:
      - type: command
        ref: aws-sts-get-caller-identity
        title: aws sts get-caller-identity
      - type: command
        ref: aws-s3-sync
        title: aws s3 sync
      - type: command
        ref: aws-eks-update-kubeconfig
        title: aws eks update-kubeconfig
      - type: workflow
        ref: connect-kubectl-to-a-cloud-cluster
        title: Connect kubectl to a cloud cluster
      - type: workflow
        ref: publish-a-static-site-to-s3
        title: Publish a static site to s3
  - id: perf-incident
    title: Performance and incidents
    milestone: advanced
    minutes: 75
    requires:
      - systemd-services
      - k8s-debug
    summary: Find CPU, memory and disk bottlenecks.
    why: During an incident you need evidence, not guesses.
    items:
      - type: command
        ref: vmstat
        title: vmstat
      - type: command
        ref: iostat
        title: iostat
      - type: command
        ref: sar
        title: sar
      - type: task
        ref: how-check-historical-cpu-memory-spikes
        title: Check historical cpu memory spikes
      - type: task
        ref: how-check-disk-io-bottlenecks
        title: Check disk io bottlenecks
      - type: workflow
        ref: troubleshoot-slow-server
        title: Troubleshoot slow server
---
