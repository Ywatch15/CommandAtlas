---
slug: how-build-multi-platform-image-arm-amd64
question: How do I build and push a single Docker image that works on both Apple Silicon (arm64) and Linux servers (amd64)?
alsoAsked:
  - build multi architecture docker image arm64 amd64
  - docker buildx build --platform linux/amd64,linux/arm64
  - fix exec format error docker image built on M1 M2 M3 Mac
  - push multi-platform manifest list to docker hub or ghcr
  - create docker buildx builder for multi-arch builds
  - buildx --push vs --load multi platform
  - single docker tag for both x86 and arm servers
category: docker
difficulty: advanced
supportedOS: [linux, macos, windows]
commands: [docker-build, docker-push, docker-inspect]
relatedTasks:
  [
    how-pass-build-secrets-without-leaking-layers,
    how-clean-up-buildx-builder-cache,
    how-export-and-load-image-offline,
  ]
status: draft
---

## Short answer
Create a `docker-container` Buildx builder once (`docker buildx create --use`), then run `docker buildx build --platform linux/amd64,linux/arm64 -t <repo/image:tag> --push .` to publish a multi-architecture manifest list.

```bash
docker buildx build --platform linux/amd64,linux/arm64 -t ghcr.io/org/my-app:1.0.0 --push .
```

## Steps
1. Create and activate a Buildx builder backed by the `docker-container` driver (required for multi-platform manifest lists):
   ```bash
   docker buildx create --name multiarch --driver docker-container --use && docker buildx inspect --bootstrap
   ```
   > Starts a BuildKit builder container capable of building and assembling multi-arch manifests.

2. Build both `linux/amd64` and `linux/arm64` variants and push the combined manifest list directly to your registry:
   ```bash
   docker buildx build --platform linux/amd64,linux/arm64 -t ghcr.io/org/my-app:1.0.0 --push .
   ```
   > Compiles both architectures and uploads an OCI image index under `ghcr.io/org/my-app:1.0.0`.

3. Verify the published tag contains both platform manifests:
   ```bash
   docker buildx imagetools inspect ghcr.io/org/my-app:1.0.0
   ```
   > Prints the manifest list showing both `linux/amd64` and `linux/arm64` digests.

## How it works
A multi-platform Docker tag is actually an OCI Image Index (manifest list) pointing to separate per-architecture image manifests (`amd64` and `arm64`). When `docker pull` runs on an Apple Silicon Mac or an x86_64 server, the client automatically pulls the digest matching its host CPU architecture.

## Variations
- Build strictly for `linux/amd64` on an Apple Silicon Mac and load it locally for testing (`--load` works for a *single* platform): `docker buildx build --platform linux/amd64 -t my-app:amd64 --load .`
- Use `TARGETARCH` and `BUILDPLATFORM` args inside a `Dockerfile` (`FROM --platform=$BUILDPLATFORM ...`) to cross-compile Go/Rust/Node assets natively without slow QEMU emulation.
- Set up QEMU emulation on Linux hosts before cross-building: `docker run --privileged --rm tonistiigi/binfmt --install all`

## Common mistakes
- Passing `--load` together with `--platform linux/amd64,linux/arm64`—the classic local Docker image store (`--load`) cannot hold a multi-platform manifest list directly on older engines, so push multi-platform builds directly to a registry with `--push` (or pass `--load` with a single platform).
- Using the default `docker` driver without creating a `docker-container` builder, causing `ERROR: Multi-platform build is not supported for the docker driver`.
- Relying on QEMU emulation for heavy C/C++ or Rust builds across architectures without cross-compilation, which can make `amd64` builds on ARM (or vice versa) 5–10x slower.

## See also
- [docker-build](/command/docker-build)
- [docker-push](/command/docker-push)
- [docker-inspect](/command/docker-inspect)
- [How do I use an npm token or SSH key during docker build without baking it into the final image layers?](/how/how-pass-build-secrets-without-leaking-layers)
- [How do I inspect and prune gigabytes of BuildKit build cache without deleting my local images?](/how/how-clean-up-buildx-builder-cache)
