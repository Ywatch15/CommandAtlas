---
slug: how-pass-environment-variables-to-container
question: How do I pass environment variables or a .env file into a Docker container at startup?
alsoAsked:
  - pass env variables to docker run -e
  - docker run --env-file .env explained
  - set environment variable inside docker container
  - pass local shell variable into docker run -e VAR
  - why is .env file not picked up by docker run
  - override environment variable inside container
  - pass multiple env vars to docker container
category: docker
difficulty: beginner
platforms: [ any ]
commands: [ docker-run ]
relatedTasks: [ how-run-container-in-background, how-mount-local-folder-into-container, how-open-shell-inside-running-container ]
status: draft
---

## Short answer
Pass individual variables with `-e KEY=value` (or `-e VAR_NAME` to forward a local variable from your shell) or load a whole file with `--env-file .env` during `docker run`.

```bash
docker run -d --name api --env-file .env -e NODE_ENV=production my-api:latest
```

## Platforms

### Any shell

#### Steps
1. Pass one or more environment variables directly on `docker run`:
   ```bash
   docker run -d --name api -e NODE_ENV=production -e PORT=3000 my-api:latest
   ```
   > Sets `NODE_ENV` and `PORT` inside the container's environment before starting its main process.

2. Forward an already-set variable from your current host shell without typing its value on the command line (avoids exposing secrets in shell history):
   ```bash
   docker run -d --name api -e DATABASE_URL my-api:latest
   ```
   > Reads `DATABASE_URL` from your current shell environment and injects it into the container.

3. Load multiple `KEY=VALUE` entries from a `.env` file at once:
   ```bash
   docker run -d --name api --env-file .env my-api:latest
   ```
   > Reads non-blank, non-comment `KEY=VALUE` lines from `.env` and sets them as environment variables in the container.

4. Verify the variables inside the running container:
   ```bash
   docker exec api env | grep -E "NODE_ENV|PORT"
   ```
   > Prints the active environment variables inside `api`.

#### Variations
- Combine `--env-file` with `-e` so a single flag overrides one value from the file for that run: `docker run -d --name api --env-file .env -e LOG_LEVEL=debug my-api:latest`
- Pass a single environment variable to a one-off command: `docker run --rm -e APP_ENV=staging alpine sh -c 'echo "$APP_ENV"'`
- In Windows PowerShell, double-quote values containing special characters or spaces (`-e "APP_NAME=My App"`).

## How it works
Docker sets environment variables in the container process's initial environment block when creating the container, combining `ENV` defaults from the image with any `--env-file` and `-e` overrides passed to `docker run` (later `-e` flags override earlier `--env-file` values).

## Common mistakes
- Putting unquoted spaces or shell-style variable expansion (`$OTHER_VAR`) inside `--env-file` expecting shell substitution; Docker's `--env-file` parser treats lines literally (`KEY=VALUE`), does not expand `$VAR` references inside the file, and does not strip surrounding quotes the way a shell does—keep lines clean like `KEY=value` (and ensure `.env` is in `.gitignore` so secrets are never committed).
- Passing secrets via `-e SECRET=hunter2` on multi-user Linux hosts where process arguments (`ps aux`) or `docker inspect` can expose container environment variables; prefer `--env-file` from a restricted file or Docker/orchestrator secrets.
- Expecting `ENV` changes in a `Dockerfile` to update an already-running container; environment variables are applied at container creation time, so recreate the container to pick up new values.

## See also
- [docker-run](/command/docker-run)
- [How do I start a Docker container in the background with a custom name and port mapping?](/how/how-run-container-in-background)
- [How do I open an interactive bash or sh shell inside a running container?](/how/how-open-shell-inside-running-container)
