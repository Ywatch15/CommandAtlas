---
slug: how-list-and-delete-local-images
question: How do I list all downloaded Docker images on my machine and remove unused ones?
alsoAsked:
  - list docker images and delete unused image
  - docker images vs docker rmi explained
  - delete docker image by name and tag or ID
  - why won't docker rmi delete my image container is using it
  - remove specific tag without deleting other tags of same image
  - check size of local docker images
  - clean up old docker images to free disk space
category: docker
difficulty: beginner
platforms: [ any ]
commands: [ docker-images, docker-rmi ]
relatedTasks: [ how-build-image-from-dockerfile, how-pull-specific-image-tag, how-remove-dangling-none-images ]
status: draft
---

## Short answer
List local images with `docker images`, inspect containers referencing an image with `docker ps -a --filter ancestor=<image>`, and remove an unused image tag with `docker rmi <repository>:<tag>`.

```bash
docker images && docker rmi nginx:1.25-alpine
```

## Platforms

### Any shell

#### Steps
1. List all locally stored Docker images along with their tags, IDs, and sizes:
   ```bash
   docker images
   ```
   > Prints `REPOSITORY`, `TAG`, `IMAGE ID`, `CREATED`, and `SIZE` for every image stored on your machine.

2. Check whether any running or stopped container still references the image you plan to delete:
   ```bash
   docker ps -a --filter ancestor=nginx:1.25-alpine
   ```
   > Shows any container created from `nginx:1.25-alpine`; Docker blocks image removal while a container (even a stopped one) references that image ID.

3. Remove the specific unused image tag:
   ```bash
   docker rmi nginx:1.25-alpine
   ```
   > Removes the `nginx:1.25-alpine` tag (and unshared image layers) and prints `Untagged: nginx:1.25-alpine` plus deleted layer digests.

4. Confirm the image tag is gone:
   ```bash
   docker images nginx
   ```
   > Shows remaining `nginx` tags or an empty table if none remain.

#### Variations
- Filter `docker images` to a single repository name: `docker images postgres`
- Remove an image by its short `IMAGE ID` (removes all tags pointing to that ID if unused): `docker rmi a1b2c3d4e5f6`
- Force-remove an image tag even if untagged or conflicting references exist (still stops short of deleting layers actively used by running containers): `docker rmi -f my-app:old`

## How it works
Docker images are composed of read-only layers shared across tags and containers. `docker rmi` removes the specified tag reference and deletes any image layers that are no longer referenced by other tags, containers, or child images.

## Common mistakes
- Getting `Error response from daemon: conflict: unable to delete ... (must be forced) - image is being used by stopped container <id>`; remove the stopped container first with `docker rm <id>` (after checking you do not need its writable layer) rather than forcing image deletion.
- Deleting an image tag (`nginx:latest`) that points to the *same* `IMAGE ID` as another tag (`nginx:1.27-alpine`) and expecting disk space to drop immediately; the underlying layers remain on disk until all tags and containers referencing that image ID are removed.
- Running `docker rmi -f` on shared base images (such as `ubuntu` or `node`) while multiple local builds depend on them—**warning:** forced removal can orphan tags or leave lingering layers if other images reference them; check `docker ps -a --filter ancestor=<image>` and `docker images --digests` first.

## See also
- [docker-images](/command/docker-images)
- [docker-rmi](/command/docker-rmi)
- [How do I clean up untagged `<none>` images left behind by repeated builds?](/how/how-remove-dangling-none-images)
- [Docker is eating gigabytes of disk space—how do I see what is using it and clean up safely?](/how/how-check-docker-disk-usage-and-prune)
