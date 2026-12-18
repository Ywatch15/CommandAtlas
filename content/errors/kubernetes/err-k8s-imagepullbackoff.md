---
slug: err-k8s-imagepullbackoff
title: "ImagePullBackOff / ErrImagePull"
tool: kubectl
category: kubernetes
platforms: [any]
difficulty: beginner
signatures:
  - "ImagePullBackOff"
  - "ErrImagePull"
  - "Failed to pull image <x>: rpc error"
  - "Back-off pulling image <x>"
alsoSeenAs:
  - "kubernetes cannot pull container image"
  - "pod stuck in ImagePullBackOff or ErrImagePull"
  - "manifest unknown or unauthorized when pulling image in k8s"
commands: [kubectl-get, kubectl-describe, kubectl-apply]
relatedErrors: [err-k8s-crashloopbackoff, err-kubectl-connection-refused]
status: draft
---

## What it means
The kubelet on the worker node could not download the requested container image from the registry, so the container has never started and Kubernetes is backing off before retrying.

## Likely causes
1. Typo in the image repository name or image tag (`manifest unknown` / tag does not exist).
2. The image is in a private registry (`ghcr.io`, `ECR`, `Docker Hub` private) and the Pod/ServiceAccount has no valid `imagePullSecrets`.
3. Container logs are empty because the image was never pulled; network/DNS or registry rate limits blocked the node from reaching the registry.

## How to fix it
1. Read the exact registry error message in the bottom `Events:` table of `describe pod`:
   ```bash
   kubectl describe pod myapp-pod
   ```
   > Prints the exact failure reason (`manifest unknown`, `401 Unauthorized`, or `i/o timeout`) under `Events`.
2. Check the exact `image:` string and `imagePullSecrets` configured on the pod:
   ```bash
   kubectl get pod myapp-pod -o jsonpath='{.spec.containers[*].image}{"\n"}{.spec.imagePullSecrets}'
   ```
   > Outputs the exact image tag and secret name so you can spot typos or missing pull credentials.
3. Update the Deployment manifest with the corrected tag or secret and re-apply:
   ```bash
   kubectl apply -f k8s/deployment.yaml
   ```
   > Triggers a new ReplicaSet rollout with the corrected image specification.

## Prevent it
- Pin immutable image tags or SHA-256 digests in CI/CD and verify registry credentials with `kubectl create secret docker-registry`.

## See also
- [kubectl-describe](/command/kubectl-describe)
- [kubectl-get](/command/kubectl-get)
- [kubectl-apply](/command/kubectl-apply)
