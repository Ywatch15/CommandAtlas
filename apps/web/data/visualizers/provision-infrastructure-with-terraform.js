export const provisionInfrastructureWithTerraform = {
  engine: 'state-map',
  slug: 'provision-infrastructure-with-terraform',
  title: 'Provision Infrastructure With Terraform',
  subtitle:
    'Move from provider init to saved execution plans, tracked state, and controlled teardown.',
  category: 'devops-utilities',
  states: [
    { id: 'uninit', label: 'Uninitialized Repo', sublabel: '.tf files only' },
    { id: 'initialized', label: 'Initialized', sublabel: 'Providers + backend' },
    { id: 'planned', label: 'Saved Plan', sublabel: 'tfplan reviewed' },
    { id: 'live', label: 'Provisioned State', sublabel: 'Live cloud resources' },
  ],
  transitions: [
    {
      id: 'tf-init',
      fromState: 'uninit',
      toState: 'initialized',
      reversible: true,
      label: 'Download Providers & Init Backend',
      sublabel: 'terraform init',
      risk: 'safe',
      command: 'terraform init && terraform validate',
      output:
        'Initializing the backend...\nInitializing provider plugins...\n- Installing hashicorp/aws v5.82.0...\n- Installed hashicorp/aws v5.82.0 (signed by HashiCorp)\nTerraform has created a lock file .terraform.lock.hcl\nTerraform has been successfully initialized!\nSuccess! The configuration is valid.',
      explanation:
        'Installs pinned provider binaries, initializes your local or remote state backend, writes `.terraform.lock.hcl`, and validates HCL syntax before planning.',
      whatToLookFor:
        'Commit `.terraform.lock.hcl` to Git (never commit `.terraform/` or `terraform.tfstate`), and verify `Success! The configuration is valid.` before running `plan`.',
    },
    {
      id: 'tf-plan',
      fromState: 'initialized',
      toState: 'planned',
      reversible: true,
      label: 'Generate & Review Saved Plan',
      sublabel: 'terraform plan -out=tfplan',
      risk: 'safe',
      command: 'terraform plan -out=tfplan',
      output:
        'Terraform will perform the following actions:\n  # aws_s3_bucket.assets will be created\n  + resource "aws_s3_bucket" "assets" {\n      + bucket = "myapp-static-assets-prod"\n    }\n  # aws_vpc.main will be created\n  + resource "aws_vpc" "main" { ... }\n\nPlan: 4 to add, 0 to change, 0 to destroy.\nSaved the plan to: tfplan',
      explanation:
        'Refreshes remote state, compares live cloud resources against your `.tf` files, and locks the exact diff into binary `tfplan`.',
      whatToLookFor:
        'Scan carefully for red `-` (destroy) or yellow `-/+` (must be replaced—drops and recreates databases or disks!) before approving the plan.',
    },
    {
      id: 'tf-apply',
      fromState: 'planned',
      toState: 'live',
      reversible: true,
      label: 'Apply Exact Reviewed Plan',
      sublabel: 'terraform apply tfplan',
      risk: 'caution',
      command: 'terraform apply tfplan && terraform state list',
      output:
        'aws_vpc.main: Creation complete after 3s [id=vpc-0a1b2c3d4e5f]\naws_s3_bucket.assets: Creation complete after 4s [id=myapp-static-assets-prod]\nApply complete! Resources: 4 added, 0 changed, 0 destroyed.\n\naws_s3_bucket.assets\naws_subnet.public[0]\naws_subnet.public[1]\naws_vpc.main',
      explanation:
        'Executes *only* the exact reviewed `tfplan` (avoiding surprise upstream drift between plan and apply) and lists every managed resource address now tracked in state.',
      whatToLookFor:
        'Confirm `terraform workspace show` matches your intended environment and delete temporary `tfplan` files afterward (they can contain sensitive resolved values).',
    },
    {
      id: 'tf-destroy',
      fromState: 'live',
      toState: 'initialized',
      reversible: false,
      label: 'Preview & Tear Down Disposable Infra',
      sublabel: 'terraform plan -destroy && destroy',
      risk: 'destructive',
      command: 'terraform plan -destroy && terraform destroy',
      output:
        'Plan: 0 to add, 0 to change, 4 to destroy.\nDo you really want to destroy all resources?\n  Enter a value: yes\naws_s3_bucket.assets: Destruction complete after 2s\naws_vpc.main: Destruction complete after 3s\nDestroy complete! Resources: 4 destroyed.',
      explanation:
        'Previews every resource slated for removal via `terraform plan -destroy` (alias for `apply -destroy` preview) before prompting for confirmation to delete them.',
      whatToLookFor:
        'Verify the destroy count matches only disposable dev/test resources; if you want Terraform to stop managing a resource *without* deleting it in the cloud, use a `removed {}` block or `terraform state rm` instead.',
      warning:
        '`terraform destroy` permanently deletes every managed resource in the active workspace—never run against a production workspace.',
    },
  ],
};
