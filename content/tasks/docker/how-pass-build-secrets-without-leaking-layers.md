---
slug: how-pass-build-secrets-without-leaking-layers
question: How do I use an npm token or SSH key during docker build without baking it into the final image layers?
alsoAsked:
  - pass npm token or ssh key safely to docker build
  - docker build --secret mount id src explained
  - why is docker build --build-arg insecure for secrets
  - mount private ssh key during docker build git clone
  - prevent secrets from leaking in docker history
  - buildkit secret mount dockerfile RUN --mount=type=secret
  - authenticate private npm registry in dockerfile safely
category: docker
difficulty: advanced
supportedOS: [linux, macos, windows]
commands: [docker-build, docker-inspect]
relatedTasks:
  [
    how-build-multi-platform-image-arm-amd64,
    how-inspect-image-layers-and-size,
    how-clean-up-buildx-builder-cache,
  ]
status: draft
---

## Short answer
Use BuildKit secret mounts (`RUN --mount=type=secret,id=...` in your `Dockerfile` and `docker build --secret id=...,src=...` on the CLI) so the secret is mounted only into `/run/secrets/` during that single `RUN` step and never written to any image layer.

```bash
docker build --secret id=npmrc,src=$HOME/.npmrc -t my-app:latest .
```

## Steps
1. Reference the secret strictly inside the `RUN` instruction in your `Dockerfile` (for example, mounting `~/.npmrc` temporarily for `npm ci`):
   ```bash
   # In Dockerfile:
   # RUN --mount=type=secret,id=npmrc,target=/root/.npmrc npm ci
   ```
   > Makes the secret file available only for the duration of that single `RUN` command without leaving it in the resulting layer.

2. Pass the secret file (or environment variable) via `--secret` when running `docker build` (ensure BuildKit is active, default in Docker 23+):
   ```bash
   DOCKER_BUILDKIT=1 docker build --secret id=npmrc,src="$HOME/.npmrc" -t my-app:latest .
   ```
   > Streams the secret securely into the BuildKit session without storing it in image metadata or filesystem layers.

3. Verify the secret is absent from both `docker history` and the final container filesystem:
   ```bash
   docker history --no-trunc my-app:latest && docker run --rm my-app:latest ls -la /root/.npmrc 2>&1 || true
   ```
   > Confirms zero token values appear in `docker history` and `/root/.npmrc` does not exist in the built image.

## How it works
BuildKit mounts `--secret` entries as temporary in-memory files (`tmpfs`) strictly for the execution of that single `RUN --mount=type=secret` step. Unlike `ARG`, `ENV`, or `COPY`, secret mounts never persist in the layer diff, image config JSON, or `docker history`.

## Variations
- Pass a secret directly from an environment variable instead of a file: `NPM_TOKEN=secret_val docker build --secret id=npm_token,env=NPM_TOKEN -t my-app:latest .` (read it in Dockerfile at `/run/secrets/npm_token`).
- Forward your local SSH agent cleanly for private `git clone` dependencies without copying `~/.ssh/id_*`: add `RUN --mount=type=ssh git clone ...` in `Dockerfile` and run `docker build --ssh default -t my-app:latest .`.
- Pass secrets in Docker Compose via the top-level `secrets:` block and `build.secrets:` under the service.

## Common mistakes
- Using `ARG NPM_TOKEN` + `ENV NPM_TOKEN=$NPM_TOKEN`—**warning:** `ARG` and `ENV` values are embedded permanently in image metadata and visible to anyone who runs `docker history` or `docker inspect`! Always use `RUN --mount=type=secret`.
- Running `COPY .npmrc .` followed by `RUN npm ci && rm -f .npmrc` in a later step—the earlier `COPY` layer still contains `.npmrc` forever in the image tarball!
- Putting `cat /run/secrets/token > /app/.env` inside the `RUN` step, which copies the mounted secret into a persisted file inside the image layer.

## See also
- [docker-build](/command/docker-build)
- [docker-inspect](/command/docker-inspect)
- [How do I build and push a single Docker image that works on both Apple Silicon (arm64) and Linux servers (amd64)?](/how/how-build-multi-platform-image-arm-amd64)
- [My Docker image is huge—how do I inspect each layer to see which Dockerfile step added the most weight?](/how/how-inspect-image-layers-and-size)
