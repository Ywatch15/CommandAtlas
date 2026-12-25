---
title: Cloud Engineer
audience: professional
level: Intermediate
estimatedWeeks: 14
icon: cloud
summary: AWS, Azure and GCP CLIs, identity, storage, networking and cost-aware
  automation.
status: draft
outcomes:
  - You can verify cloud identity and switch contexts safely across AWS, Azure,
    and GCP.
  - You can manage object storage, sync static sites, and inspect cloud logs
    from the shell.
  - You can connect kubectl to managed clusters and ship container workloads.
  - You can codify cloud infrastructure repeatably with Terraform.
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
  - id: aws-identity
    title: AWS identity and setup
    milestone: foundations
    minutes: 35
    requires: []
    summary: Configure profiles and verify caller identity.
    why: Always confirm which account you are mutating.
    items:
      - type: command
        ref: aws
        title: aws
      - type: command
        ref: aws-configure
        title: aws-configure
      - type: command
        ref: aws-sts-get-caller-identity
        title: aws-sts-get-caller-identity
      - type: command
        ref: aws-iam-get-user
        title: aws-iam-get-user
  - id: azure-gcp-id
    title: Azure and GCP login
    milestone: foundations
    minutes: 35
    requires: []
    summary: Authenticate and select active subscriptions.
    why: Multi-cloud teams switch accounts constantly.
    items:
      - type: command
        ref: az-login
        title: az-login
      - type: command
        ref: az-account-list
        title: az-account-list
      - type: command
        ref: az-account-set
        title: az-account-set
      - type: command
        ref: gcloud-auth-login
        title: gcloud-auth-login
      - type: command
        ref: gcloud-config-set
        title: gcloud-config-set
  - id: aws-storage
    title: AWS S3 storage ops
    milestone: foundations
    minutes: 40
    requires:
      - aws-identity
    summary: List, copy, and sync buckets cleanly.
    why: Object storage underpins static sites and backups.
    items:
      - type: command
        ref: aws-s3-ls
        title: aws-s3-ls
      - type: command
        ref: aws-s3-cp
        title: aws-s3-cp
      - type: command
        ref: aws-s3-sync
        title: aws-s3-sync
      - type: workflow
        ref: publish-a-static-site-to-s3
        title: publish a static site to s3
  - id: azure-gcp-store
    title: Azure & GCP object storage
    milestone: core
    minutes: 35
    requires:
      - azure-gcp-id
    summary: Upload and inspect blobs across clouds.
    why: Core storage patterns translate across providers.
    items:
      - type: command
        ref: az-storage-blob-upload
        title: az-storage-blob-upload
      - type: command
        ref: gcloud-storage-ls
        title: gcloud-storage-ls
      - type: command
        ref: gcloud-storage-cp
        title: gcloud-storage-cp
  - id: aws-compute
    title: EC2 instances and logs
    milestone: core
    minutes: 45
    requires:
      - aws-identity
    summary: Describe, launch, and tail CloudWatch logs.
    why: CLI queries beat clicking through web consoles.
    items:
      - type: command
        ref: aws-ec2-describe-instances
        title: aws-ec2-describe-instances
      - type: command
        ref: aws-ec2-run-instances
        title: aws-ec2-run-instances
      - type: command
        ref: aws-logs-tail
        title: aws-logs-tail
      - type: command
        ref: jq
        title: jq
  - id: azure-gcp-vm
    title: Azure VMs and GCP compute
    milestone: core
    minutes: 45
    requires:
      - azure-gcp-id
    summary: Provision VMs and connect securely.
    why: Automating compute avoids manual console drift.
    items:
      - type: command
        ref: az-group-create
        title: az-group-create
      - type: command
        ref: az-vm-create
        title: az-vm-create
      - type: command
        ref: gcloud-compute-instances-list
        title: gcloud-compute-instances-list
      - type: command
        ref: gcloud-compute-ssh
        title: gcloud-compute-ssh
  - id: serverless-cli
    title: Serverless CLI deploys
    milestone: core
    minutes: 40
    requires:
      - aws-storage
    summary: Ship and update managed functions cleanly.
    why: Repeatable deploys prevent broken staging updates.
    items:
      - type: command
        ref: az-webapp-up
        title: az-webapp-up
      - type: command
        ref: az-functionapp-update
        title: az-functionapp-update
      - type: command
        ref: gcloud-functions-deploy
        title: gcloud-functions-deploy
      - type: command
        ref: gcloud-app-deploy
        title: gcloud-app-deploy
  - id: cloud-net
    title: DNS, TLS and HTTP checks
    milestone: practitioner
    minutes: 40
    requires:
      - aws-compute
    summary: Verify endpoints, headers, and certificates.
    why: Confirm external reachability after every deploy.
    items:
      - type: command
        ref: curl
        title: curl
      - type: command
        ref: dig
        title: dig
      - type: command
        ref: openssl
        title: openssl
      - type: workflow
        ref: test-an-api-from-the-terminal
        title: test an api from the terminal
  - id: cloud-ssh
    title: Secure cloud SSH access
    milestone: practitioner
    minutes: 40
    requires:
      - azure-gcp-vm
    summary: Use SSH keys and jump hosts cleanly.
    why: Never leave password auth open on cloud VMs.
    items:
      - type: command
        ref: ssh
        title: ssh
      - type: command
        ref: ssh-keygen
        title: ssh-keygen
      - type: command
        ref: scp
        title: scp
      - type: workflow
        ref: set-up-passwordless-ssh
        title: set up passwordless ssh
  - id: managed-k8s
    title: Connect to managed clusters
    milestone: practitioner
    minutes: 50
    requires:
      - aws-compute
    summary: Fetch kubeconfig for EKS, AKS, and GKE.
    why: Switch cluster contexts cleanly before applying.
    items:
      - type: command
        ref: aws-eks-update-kubeconfig
        title: aws-eks-update-kubeconfig
      - type: command
        ref: az-aks-get-credentials
        title: az-aks-get-credentials
      - type: command
        ref: gcloud-container-clusters-get-credentials
        title: gcloud-container-clusters-get-credentials
      - type: workflow
        ref: connect-kubectl-to-a-cloud-cluster
        title: connect kubectl to a cloud cluster
  - id: cloud-docker
    title: Build and push images
    milestone: practitioner
    minutes: 50
    requires:
      - managed-k8s
    summary: Build, tag, and push registry images.
    why: Immutable tags make cloud rollbacks predictable.
    items:
      - type: command
        ref: docker-build
        title: docker-build
      - type: command
        ref: docker-tag
        title: docker-tag
      - type: command
        ref: docker-login
        title: docker-login
      - type: command
        ref: docker-push
        title: docker-push
  - id: iac-terraform
    title: Infrastructure with Terraform
    milestone: advanced
    minutes: 60
    requires:
      - aws-storage
    summary: Plan, apply, and inspect cloud state safely.
    why: Reviewable IaC eliminates click-ops drift.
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
  - id: gcp-iam
    title: Service accounts & IAM
    milestone: advanced
    minutes: 40
    requires:
      - azure-gcp-id
    summary: Create scoped service identities safely.
    why: Least privilege limits compromised key blast radius.
    items:
      - type: command
        ref: gcloud-iam-service-accounts-create
        title: gcloud-iam-service-accounts-create
      - type: command
        ref: aws-iam-get-user
        title: aws-iam-get-user
      - type: command
        ref: az-deployment-group-create
        title: az-deployment-group-create
  - id: cloud-cleanup
    title: Teardown and cost hygiene
    milestone: advanced
    minutes: 40
    requires:
      - iac-terraform
    summary: Destroy unused stacks and prune images.
    why: Clean teardowns keep cloud bills predictable.
    items:
      - type: command
        ref: terraform-destroy
        title: terraform-destroy
      - type: command
        ref: docker-system-prune
        title: docker-system-prune
      - type: workflow
        ref: clean-up-docker-disk-space
        title: clean up docker disk space
---
