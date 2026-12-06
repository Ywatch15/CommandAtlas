---
slug: provision-infrastructure-with-terraform
title: Provision Infrastructure With Terraform
category: devops-utilities
difficulty: intermediate
tags: [terraform, iac, cloud, provisioning, devops]
estimatedTime: 15 minutes
prerequisites: []
steps:
  - command: terraform-init
    note: Download required provider plugins and initialize the state backend.
  - command: terraform-plan
    note: Generate and save an exact execution plan showing every resource to create, change, or destroy.
  - command: terraform-apply
    note: Apply the saved plan file so only the exact reviewed changes execute.
  - command: terraform-state-list
    note: Inspect every resource address now tracked in Terraform state.
  - command: terraform-destroy
    note: Preview a destroy plan first, then tear down disposable infrastructure cleanly when finished.
relatedWorkflows: [configure-servers-with-ansible, publish-a-static-site-to-s3, connect-kubectl-to-a-cloud-cluster]
status: draft
---

## Overview
Clicking through cloud consoles to build networks, buckets, and virtual machines makes environments impossible to reproduce or tear down cleanly. This workflow initializes a Terraform project, reviews an exact saved execution plan before changing live resources, audits state, and tears down test infrastructure safely. Targets Linux, macOS, and Windows shells (PowerShell or Command Prompt); requires Terraform CLI installed, valid cloud provider credentials, and `.tf` configuration files in your working directory.

## Workflow Execution

### Step 1: Initialize providers and backend with `terraform-init`
```bash
terraform init
```
Reads your `.tf` files, downloads the pinned provider plugins (such as `hashicorp/aws`), initializes your local or remote state backend, and creates `.terraform.lock.hcl` (`Terraform has been successfully initialized!`).

Running `terraform init` first is mandatory in any new checkout or after adding a provider or module, because Terraform cannot validate or plan without the provider schemas installed.

### Step 2: Generate and review an execution plan with `terraform-plan`
```bash
terraform plan -out=tfplan
```
Refreshes remote state, compares it against your `.tf` files, and prints a color-coded diff showing `+` (create), `~` (modify in place), and `-/+` (destroy and recreate), saving the exact plan to `tfplan`.

Always read the `Plan: X to add, Y to change, Z to destroy` summary carefully before applying. Saving `-out=tfplan` guarantees that nothing changes between your review and execution.

### Step 3: Execute the reviewed plan with `terraform-apply`
```bash
terraform apply tfplan
```
Applies *only* the exact actions recorded in `tfplan` without re-calculating a new plan, printing progress for each resource and any defined `Outputs:` at the end.

Applying a saved `tfplan` file—instead of running bare `terraform apply -auto-approve`—eliminates the risk of unexpected upstream drift causing surprise deletions during apply.

### Step 4: Verify tracked resources with `terraform-state-list`
```bash
terraform state list
```
Prints every managed resource address currently recorded in Terraform state (for example, `aws_s3_bucket.assets` and `aws_vpc.main`).

Inspecting state confirms Terraform registered every created resource cleanly and gives you exact resource addresses if you ever need to inspect details with `terraform state show <address>`.

### Step 5: Preview and tear down disposable infrastructure with `terraform-destroy`
```bash
terraform plan -destroy
terraform destroy
```
**Warning:** `terraform destroy` permanently deletes every cloud resource managed in the current workspace and state file, including databases and storage buckets if not protected by `prevent_destroy`. Never run `terraform destroy` against a production workspace.

Running `terraform plan -destroy` first lets you audit every single resource slated for deletion before typing `yes` at the `terraform destroy` confirmation prompt, ensuring test environments leave zero orphaned billable resources behind.

## References
- [terraform-init command reference](/command/terraform-init)
- [terraform-plan command reference](/command/terraform-plan)
- [terraform-apply command reference](/command/terraform-apply)
- [terraform-state-list command reference](/command/terraform-state-list)
- [terraform-destroy command reference](/command/terraform-destroy)
