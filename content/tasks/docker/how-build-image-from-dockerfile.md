---
slug: how-build-image-from-dockerfile
question: How do I build a Docker image from a Dockerfile and tag it with a name and version?
alsoAsked:
  - docker build tag image with name and version
  - build docker image from custom dockerfile path
  - docker build -t explained context dot
  - build docker image without cache docker build --no-cache
  - pass build argument ARG during docker build
  - build docker image and check resulting tags
  - dockerfile in subdirectory how to build
category: docker
difficulty: beginner
platforms: [ any ]
commands: [ docker-build ]
relatedTasks: [ how-list-and-delete-local-images, how-inspect-image-layers-and-size ]
status: draft
---

## Short answer
Run `docker build -t <name>:<tag> <build-context>` from your project folder to build an image from its `Dockerfile` and assign a repository name and version tag.

```bash
docker build -t my-app:1.0.0 .
```

## Platforms

### Any shell

#### Steps
1. Build the image from the `Dockerfile` in the current directory (`.`) and tag it with a name and version:
   ```bash
   docker build -t my-app:1.0.0 .
   ```
   > Sends the build context (`.`) to the Docker daemon, executes each Dockerfile instruction step by step, and tags the resulting image `my-app:1.0.0`.

2. Apply a second tag (such as `latest`) in the same build command:
   ```bash
   docker build -t my-app:1.0.0 -t my-app:latest .
   ```
   > Attaches both `my-app:1.0.0` and `my-app:latest` to the built image ID.

3. Verify the newly built image appears in your local image list:
   ```bash
   docker images my-app
   ```
   > Displays `REPOSITORY`, `TAG`, `IMAGE ID`, `CREATED`, and `SIZE` for `my-app`.

#### Variations
- Build using a non-default Dockerfile filename or location while keeping `.` as the build context: `docker build -f docker/Dockerfile.dev -t my-app:dev .`
- Pass build-time `ARG` values into the Dockerfile: `docker build --build-arg NODE_VERSION=22 -t my-app:22 .`
- Force a fresh build that ignores cached `RUN` layers: `docker build --no-cache -t my-app:1.0.0 .`

## How it works
`docker build` packages files from the specified build context directory (respecting `.dockerignore`) and sends them to the Docker daemon. Each instruction in the `Dockerfile` (`FROM`, `WORKDIR`, `COPY`, `RUN`, `CMD`) creates a layer or metadata entry, caching intermediate layers so repeated builds only re-run steps from the first changed instruction onward.

## Common mistakes
- Using `.` as the build context in a directory containing huge folders (like `node_modules`, `.git`, or large datasets) without a `.dockerignore` file; Docker sends the entire context to the daemon before building—add a `.dockerignore` file to exclude unnecessary files and speed up builds.
- Forgetting the trailing `.` (build context path) at the end of `docker build -t my-app:1.0.0 .`; `docker build` requires a context argument (a directory path, URL, or `-` for stdin).
- Placing `COPY . .` near the very top of a `Dockerfile` before `npm ci` or `pip install`, which invalidates dependency installation cache every time a single source file changes; copy dependency manifests (`package*.json` or `requirements.txt`) and install dependencies first before copying application code.

## See also
- [docker-build](/command/docker-build)
- [How do I list all downloaded Docker images on my machine and remove unused ones?](/how/how-list-and-delete-local-images)
- [Docker keeps using a stale build layer—how do I force a clean rebuild without cache?](/how/how-rebuild-image-without-cache)
- [How do I log in to Docker Hub or GHCR, tag a local image, and push it?](/how/how-tag-and-push-image-to-registry)
