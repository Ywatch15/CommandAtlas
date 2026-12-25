---
title: Platform and Kubernetes Engineer
audience: senior
level: Advanced
estimatedWeeks: 20
icon: wheel
summary: "Build internal platforms: clusters, RBAC, networking, releases and
  golden paths."
status: draft
outcomes:
  - You can operate clusters, contexts, namespaces, and RBAC policies safely.
  - You can build minimal container images and run multi-service stacks locally.
  - You can package, upgrade, and roll back Kubernetes applications with Helm.
  - You can standardize provisioning with Terraform, Packer, and Ansible.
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
  - id: k8s-context
    title: Cluster info and contexts
    milestone: foundations
    minutes: 35
    requires: []
    summary: Verify active cluster and API resources.
    why: Running apply on the wrong context causes outages.
    items:
      - type: command
        ref: kubectl-config
        title: kubectl-config
      - type: command
        ref: kubectl-cluster-info
        title: kubectl-cluster-info
      - type: command
        ref: kubectl-api-resources
        title: kubectl-api-resources
  - id: container-core
    title: Container image craft
    milestone: foundations
    minutes: 45
    requires: []
    summary: Build, inspect, and tag OCI images cleanly.
    why: Small clean images deploy faster and safer.
    items:
      - type: command
        ref: docker-build
        title: docker-build
      - type: command
        ref: docker-images
        title: docker-images
      - type: command
        ref: docker-inspect
        title: docker-inspect
      - type: workflow
        ref: containerize-and-run-an-app
        title: containerize and run an app
  - id: k8s-objects
    title: Declarative manifests
    milestone: foundations
    minutes: 45
    requires:
      - k8s-context
    summary: Apply YAML and explore schema docs.
    why: Knowing explain saves endless YAML guesswork.
    items:
      - type: command
        ref: kubectl-apply
        title: kubectl-apply
      - type: command
        ref: kubectl-get
        title: kubectl-get
      - type: command
        ref: kubectl-explain
        title: kubectl-explain
      - type: command
        ref: yq
        title: yq
  - id: k8s-rbac
    title: RBAC and auth verification
    milestone: core
    minutes: 40
    requires:
      - k8s-objects
    summary: Test permissions with auth can-i before rollout.
    why: Least-privilege RBAC protects shared clusters.
    items:
      - type: command
        ref: kubectl-auth
        title: kubectl-auth
      - type: command
        ref: kubectl-label
        title: kubectl-label
      - type: command
        ref: kubectl-annotate
        title: kubectl-annotate
  - id: k8s-debug-core
    title: Pod triage and exec
    milestone: core
    minutes: 50
    requires:
      - k8s-objects
    summary: Read events, logs, and exec into pods.
    why: Systematic debugging shrinks platform tickets.
    items:
      - type: command
        ref: kubectl-describe
        title: kubectl-describe
      - type: command
        ref: kubectl-logs
        title: kubectl-logs
      - type: command
        ref: kubectl-exec
        title: kubectl-exec
      - type: command
        ref: kubectl-events
        title: kubectl-events
      - type: workflow
        ref: troubleshoot-a-failing-pod
        title: troubleshoot a failing pod
  - id: k8s-errors
    title: OOM, PullBackOff & CrashLoop
    milestone: core
    minutes: 50
    requires:
      - k8s-debug-core
    summary: Map common pod errors directly to fixes.
    why: Teams hit the same five failure modes daily.
    items:
      - type: error
        ref: err-k8s-crashloopbackoff
        title: k8s crashloopbackoff
      - type: error
        ref: err-k8s-imagepullbackoff
        title: k8s imagepullbackoff
      - type: error
        ref: err-k8s-oomkilled
        title: k8s oomkilled
      - type: command
        ref: kubectl-top
        title: kubectl-top
  - id: k8s-scale
    title: Scaling and port-forward
    milestone: core
    minutes: 40
    requires:
      - k8s-objects
    summary: Scale workloads and forward local debug ports.
    why: Quick inspection without exposing public ingress.
    items:
      - type: command
        ref: kubectl-scale
        title: kubectl-scale
      - type: command
        ref: kubectl-port-forward
        title: kubectl-port-forward
      - type: command
        ref: kubectl-edit
        title: kubectl-edit
      - type: command
        ref: kubectl-create
        title: kubectl-create
  - id: node-ops
    title: Node scheduling and drains
    milestone: practitioner
    minutes: 50
    requires:
      - k8s-debug-core
    summary: Cordon, taint, and drain nodes cleanly.
    why: Safe upgrades depend on graceful pod eviction.
    items:
      - type: command
        ref: kubectl-cordon
        title: kubectl-cordon
      - type: command
        ref: kubectl-taint
        title: kubectl-taint
      - type: command
        ref: kubectl-drain
        title: kubectl-drain
      - type: command
        ref: kubectl-delete
        title: kubectl-delete
  - id: helm-basics
    title: Package apps with Helm
    milestone: practitioner
    minutes: 55
    requires:
      - k8s-objects
    summary: Add repos, install charts, and inspect releases.
    why: Golden charts standardize team deployments.
    items:
      - type: command
        ref: helm-repo-add
        title: helm-repo-add
      - type: command
        ref: helm-install
        title: helm-install
      - type: command
        ref: helm-list
        title: helm-list
      - type: workflow
        ref: release-with-helm
        title: release with helm
  - id: helm-rollout
    title: Upgrades and fast rollbacks
    milestone: practitioner
    minutes: 50
    requires:
      - helm-basics
    summary: Upgrade safely and roll back bad releases.
    why: Every release path needs a one-command undo.
    items:
      - type: command
        ref: helm-upgrade
        title: helm-upgrade
      - type: command
        ref: helm-rollback
        title: helm-rollback
      - type: command
        ref: kubectl-rollout
        title: kubectl-rollout
      - type: workflow
        ref: roll-back-a-bad-kubernetes-deploy
        title: roll back a bad kubernetes deploy
  - id: compose-dev
    title: Local developer stacks
    milestone: practitioner
    minutes: 45
    requires:
      - container-core
    summary: Mirror platform stacks on laptops with Compose.
    why: Fast local loops lower CI queue load.
    items:
      - type: command
        ref: docker-compose
        title: docker-compose
      - type: command
        ref: docker-network
        title: docker-network
      - type: command
        ref: docker-volume
        title: docker-volume
      - type: workflow
        ref: run-a-local-stack-with-compose
        title: run a local stack with compose
  - id: iac-tf
    title: Provision clusters with Terraform
    milestone: advanced
    minutes: 60
    requires:
      - k8s-context
    summary: Manage cluster infra and remote state.
    why: Clusters themselves belong in versioned IaC.
    items:
      - type: command
        ref: terraform-init
        title: terraform-init
      - type: command
        ref: terraform-plan
        title: terraform-plan
      - type: command
        ref: terraform-apply
        title: terraform-apply
      - type: command
        ref: terraform-state-list
        title: terraform-state-list
      - type: workflow
        ref: provision-infrastructure-with-terraform
        title: provision infrastructure with terraform
  - id: golden-images
    title: Base images with Packer
    milestone: advanced
    minutes: 50
    requires:
      - iac-tf
    summary: Bake immutable VM images repeatably.
    why: Immutable nodes shorten boot and recovery times.
    items:
      - type: command
        ref: packer
        title: packer
      - type: command
        ref: vagrant
        title: vagrant
      - type: workflow
        ref: spin-up-a-dev-vm-with-vagrant
        title: spin up a dev vm with vagrant
  - id: fleet-config
    title: Fleet config with Ansible
    milestone: advanced
    minutes: 55
    requires:
      - node-ops
    summary: Automate OS baselines and secrets with Vault.
    why: Consistent hosts keep Kubernetes predictable.
    items:
      - type: command
        ref: ansible
        title: ansible
      - type: command
        ref: ansible-playbook
        title: ansible-playbook
      - type: command
        ref: ansible-vault
        title: ansible-vault
      - type: workflow
        ref: configure-servers-with-ansible
        title: configure servers with ansible
---
