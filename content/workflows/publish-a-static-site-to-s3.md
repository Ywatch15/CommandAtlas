---
slug: publish-a-static-site-to-s3
title: Publish a Static Site to S3
category: cloud-cli
difficulty: beginner
tags: [aws, s3, static-site, deployment, cloud-cli]
estimatedTime: 10 minutes
prerequisites: []
steps:
  - command: aws-configure
    note: Configure your AWS access credentials, default region, and output format under a named profile.
  - command: aws-sts-get-caller-identity
    note: Confirm the exact AWS account ID and IAM identity before touching any cloud bucket.
  - command: aws-s3-sync
    note: Dry-run the upload first to preview additions and deletions, then sync your build folder to S3.
  - command: aws-s3-ls
    note: List the bucket contents afterward to verify your uploaded files and timestamps.
relatedWorkflows: [connect-kubectl-to-a-cloud-cluster, provision-infrastructure-with-terraform, transfer-files-between-machines]
status: draft
---

## Overview
Uploading a static website build manually through the AWS web console is slow and leaves old hashed assets cluttering your bucket. This workflow configures a named AWS profile, verifies which AWS account you are authenticated to, previews changes with a dry run, syncs your build directory to S3, and verifies the live objects. Targets Linux, macOS, and Windows shells (PowerShell or Command Prompt); requires AWS CLI v2, an existing S3 bucket, and a built `./dist` folder.

## Workflow Execution

### Step 1: Set up your named AWS profile with `aws-configure`
```bash
aws configure --profile site-deploy
```
Prompts for your AWS Access Key ID, Secret Access Key, default region (such as `us-east-1`), and default output format (`json`), saving them cleanly under the `site-deploy` profile in `~/.aws/credentials` and `~/.aws/config`.

Using a named `--profile` instead of overwriting `default` keeps personal, staging, and production credentials separated so you do not accidentally deploy to the wrong account.

### Step 2: Verify your active AWS account with `aws-sts-get-caller-identity`
```bash
aws sts get-caller-identity --profile site-deploy
```
Prints a JSON object with `UserId`, `Account` (12-digit AWS account ID), and `Arn`. Confirm the `Account` ID matches the target environment before running any write command.

Checking `get-caller-identity` takes one second, costs nothing, and prevents the costly mistake of syncing files into a bucket in the wrong AWS account.

### Step 3: Dry-run and upload your build directory with `aws-s3-sync`
```bash
aws s3 sync ./dist s3://my-static-site-bucket/ --delete --dryrun --profile site-deploy
aws s3 sync ./dist s3://my-static-site-bucket/ --delete --profile site-deploy
```
**Warning:** `--delete` removes any file in the S3 bucket that does not exist in `./dist`. Always run with `--dryrun` first and inspect every `(dryrun) delete:` line—if `./dist` is empty or points to the wrong folder, `--delete` would wipe the entire bucket.

Once the dry-run output lists only the expected uploads and stale-asset removals, run the second command to upload only changed files incrementally.

### Step 4: Verify uploaded files in the bucket with `aws-s3-ls`
```bash
aws s3 ls s3://my-static-site-bucket/ --human-readable --summarize --profile site-deploy
```
Lists top-level files (`index.html`, `assets/`) with their upload timestamps, human-readable sizes, total object count, and total size.

Checking `aws s3 ls` confirms `index.html` and your latest assets landed at the bucket root rather than nested inside an accidental `dist/` subfolder.

## References
- [aws-configure command reference](/command/aws-configure)
- [aws-sts-get-caller-identity command reference](/command/aws-sts-get-caller-identity)
- [aws-s3-sync command reference](/command/aws-s3-sync)
- [aws-s3-ls command reference](/command/aws-s3-ls)
