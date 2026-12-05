---
slug: how-tag-and-push-image-to-registry
question: How do I log in to Docker Hub or GHCR, tag a local image, and push it?
alsoAsked:
  - push docker image to docker hub or github container registry
  - docker tag and docker push tutorial
  - docker login ghcr.io with personal access token
  - push local image under new repository name docker
  - denied requested access to the resource is denied docker push fix
  - tag image with version and latest before pushing
  - upload custom docker image to registry
category: docker
difficulty: beginner
platforms: [ any ]
commands: [ docker-login, docker-tag, docker-push ]
relatedTasks: [ how-build-image-from-dockerfile, how-pull-specific-image-tag, how-list-and-delete-local-images ]
status: draft
---

## Short answer
Authenticate with `docker login`, add a registry/namespace tag with `docker tag <local-image> <registry>/<namespace>/<repo>:<tag>`, and upload it with `docker push <registry>/<namespace>/<repo>:<tag>`.

```bash
docker tag my-app:1.0.0 docker.io/myuser/my-app:1.0.0 && docker push docker.io/myuser/my-app:1.0.0
```

## Platforms

### Any shell

#### Steps
1. Log in to your registry (Docker Hub by default, or pass a registry host such as `ghcr.io` for GitHub Container Registry):
   ```bash
   docker login ghcr.io -u myuser
   ```
   > Prompts for your password or personal access token (use a token from stdin when scripting: `echo "$GHCR_TOKEN" | docker login ghcr.io -u myuser --password-stdin`) and prints `Login Succeeded`.

2. Tag your local image with the target registry path and version tag (and optionally a `latest` tag):
   ```bash
   docker tag my-app:1.0.0 ghcr.io/myuser/my-app:1.0.0 && docker tag my-app:1.0.0 ghcr.io/myuser/my-app:latest
   ```
   > Creates additional tag aliases pointing to the exact same local image ID without duplicating image layers on disk.

3. Push the tagged image to the remote registry:
   ```bash
   docker push ghcr.io/myuser/my-app:1.0.0 && docker push ghcr.io/myuser/my-app:latest
   ```
   > Uploads only the layers not already present in the remote registry and prints the pushed manifest digest.

#### Variations
- Push to Docker Hub under your username or organization namespace: `docker tag my-app:1.0.0 myuser/my-app:1.0.0 && docker push myuser/my-app:1.0.0`
- Log out and remove stored credentials from the local Docker config when done on a shared machine: `docker logout ghcr.io`
- In Windows PowerShell, pipe a token via stdin safely without writing it in plain text flags: `$env:GHCR_TOKEN | docker login ghcr.io -u myuser --password-stdin`.

## How it works
Registries route pushes using the prefix of the image tag (for example, `ghcr.io/myuser/my-app:1.0.0` routes to `ghcr.io` under namespace `myuser`). `docker tag` creates a new local reference pointing to the existing image ID, and `docker push` authenticates against that registry and uploads its layer blobs and manifest.

## Common mistakes
- Pushing an untagged or locally named image (`docker push my-app:1.0.0`) without your Docker Hub username or registry prefix; Docker tries to push to `docker.io/library/my-app:1.0.0` (official library namespace) and fails with `denied: requested access to the resource is denied`.
- Passing `--password` directly on the CLI (`docker login -p secret`), which exposes your token or password in shell command history and process listings; always use `--password-stdin` or interactive password entry.
- Pushing only `:latest` instead of an immutable version tag like `:1.0.0` or `:<git-sha>`, making it hard to roll back or know which exact build is deployed; push both a version/commit tag and `:latest` when appropriate.

## See also
- [docker-login](/command/docker-login)
- [docker-tag](/command/docker-tag)
- [docker-push](/command/docker-push)
- [How do I build a Docker image from a Dockerfile and tag it with a name and version?](/how/how-build-image-from-dockerfile)
- [How do I download a specific version of an image from Docker Hub before running it?](/how/how-pull-specific-image-tag)
