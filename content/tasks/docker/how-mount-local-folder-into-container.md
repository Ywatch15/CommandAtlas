---
slug: how-mount-local-folder-into-container
question: How do I mount a local directory into a container so code changes sync live?
alsoAsked:
  - bind mount local folder into docker container
  - docker run -v vs --mount bind explained
  - live reload code changes inside docker container
  - mount current directory into docker container linux macos windows
  - read only bind mount in docker :ro
  - selinux permission denied bind mount linux :z
  - sync local folder with container directory
category: docker
difficulty: beginner
platforms: [ any ]
commands: [ docker-run ]
relatedTasks: [ how-run-container-in-background ]
status: draft
---

## Short answer
Use `--mount type=bind,src=<host-path>,dst=<container-path>` (or `-v <host-path>:<container-path>`) with an absolute host path so edits on your machine appear immediately inside the container.

```bash
docker run -d --name dev-web --mount type=bind,src="$(pwd)/html",dst=/usr/share/nginx/html -p 8080:80 nginx:alpine
```

## Platforms

### Any shell

#### Steps
1. Mount a local directory into the container using `--mount type=bind` (using `"$(pwd)"` so the host path is explicit and absolute):
   ```bash
   docker run -d --name dev-web --mount type=bind,src="$(pwd)/html",dst=/usr/share/nginx/html -p 8080:80 nginx:alpine
   ```
   > Links `$(pwd)/html` on your host directly to `/usr/share/nginx/html` inside `dev-web`; unlike `-v`, `--mount` fails immediately if the source directory does not exist rather than silently creating a root-owned folder.

2. Edit or add a file inside `./html` on your host and verify the container sees it right away:
   ```bash
   echo "<h1>Live from host</h1>" > ./html/index.html && curl -s http://localhost:8080
   ```
   > Serves the updated file immediately without rebuilding the image or restarting the container.

3. Mount a sensitive config or static directory read-only (`readonly` on `--mount`, or `:ro` on `-v`) when the container should not modify host files:
   ```bash
   docker run -d --name docs-view --mount type=bind,src="$(pwd)/docs",dst=/usr/share/nginx/html,readonly -p 8081:80 nginx:alpine
   ```
   > Prevents processes inside the container from writing or deleting files in `./docs`.

#### Variations
- Equivalent `-v` shorthand (note on Windows PowerShell use `${PWD}` instead of `$(pwd)`): `docker run -d --name dev-web -v "$(pwd)/html:/usr/share/nginx/html" -p 8080:80 nginx:alpine`
- Add `:z` or `:Z` on SELinux-enforcing Linux distributions (such as Fedora or RHEL) if container processes get `Permission denied` on bind-mounted directories: `-v "$(pwd)/html:/usr/share/nginx/html:z"`
- Keep an internal container folder (such as `/app/node_modules`) isolated from being overwritten by a host source bind mount: mount your code to `/app` and add an anonymous or named volume on `/app/node_modules`.

## How it works
A bind mount maps an existing directory or file from the host filesystem directly into the container's mount namespace. Both the host and the container read and write the exact same underlying files on disk, bypassing the container's copy-on-write layer.

## Common mistakes
- Using `-v ./html:/app` with a relative path and getting `includes invalid specification` or unexpected paths depending on shell/client version; always pass an explicit path like `"$(pwd)/html"` on Linux/macOS or `"${PWD}/html"` in PowerShell.
- Bind-mounting a local source directory over a folder that already contains files inside the image (such as `/app/node_modules` or `/usr/share/nginx/html`) and wondering why the image's files disappeared; a bind mount *hides* whatever was in that container path underneath it—use a named volume (`docker-volume`) instead when you want Docker to initialize and manage persistent data.
- Passing `:Z` (private unshared SELinux label) on a directory shared across multiple containers; `:Z` relabels the host directory exclusively for one container and can block other containers from accessing it—use `:z` for shared content or `:ro` for read-only mounts.

## See also
- [docker-run](/command/docker-run)
- [How do I create a named Docker volume so database data survives container deletion?](/how/how-create-and-persist-named-volume)
- [How do I copy a config file or log between my host machine and a container?](/how/how-copy-files-to-or-from-container)
