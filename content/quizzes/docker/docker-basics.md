---
title: Docker basics quiz
passMark: 70
questions:
  - id: q1
    type: mcq
    prompt: Which command lists only currently running containers?
    options: ["docker ps", "docker ps -a", "docker images", "docker volume ls"]
    answer: 0
    explain: "`docker ps` displays active running containers. `docker ps -a` also includes stopped and exited containers."
    commandRef: docker-ps
  - id: q2
    type: mcq
    prompt: Which flag in `docker run` publishes container port `80` on host port `8080`?
    options: ["-v 8080:80", "-p 8080:80", "-e 8080:80", "-d 8080:80"]
    answer: 1
    explain: "`-p hostPort:containerPort` forwards host port `8080` to container port `80`. `-v` mounts a volume instead of publishing a port."
    commandRef: docker-run
  - id: q3
    type: mcq
    prompt: Which command opens an interactive bash shell inside an already running container named `web`?
    options: ["docker run -it web bash", "docker exec -it web bash", "docker logs -f web", "docker start web"]
    answer: 1
    explain: "`docker exec -it web bash` runs a new shell inside the existing container. `docker run` creates a brand-new container from an image."
    commandRef: docker-exec
  - id: q4
    type: mcq
    prompt: Which command streams live stdout and stderr output from a container named `api`?
    options: ["docker inspect api", "docker logs -f api", "docker ps api", "docker cp api"]
    answer: 1
    explain: "`docker logs -f` follows live container log output. `docker inspect` dumps JSON metadata instead of streaming application logs."
    commandRef: docker-logs
  - id: q5
    type: fix
    prompt: Which command is broken when you want to build an image tagged `myapp:1.0` from the Dockerfile in the current directory?
    options: ["docker build -t myapp:1.0 .", "docker build -t myapp:1.0", "docker build --tag myapp:1.0 .", "docker build -f Dockerfile -t myapp:1.0 ."]
    answer: 1
    explain: "`docker build -t myapp:1.0` omits the required build context path (`.`). Without a context argument, Docker fails immediately."
    commandRef: docker-build
  - id: q6
    type: multi
    prompt: Which two commands remove stopped containers or inspect disk space used by Docker objects?
    options:
      - "`docker system df`"
      - "`docker system prune`"
      - "`docker images -f`"
      - "`docker pull --clean`"
    answer: [0, 1]
    explain: "`docker system df` reports space consumed by images, containers, and volumes, and `docker system prune` removes unused data. `docker pull` only downloads images."
    commandRef: docker-system-df
  - id: q7
    type: mcq
    prompt: Which command stops a running container gracefully before forcing removal?
    options: ["docker rm -f", "docker stop", "docker rmi", "docker pull"]
    answer: 1
    explain: "`docker stop` sends `SIGTERM` so the process can clean up before exiting. `docker rmi` removes images, not running containers."
    commandRef: docker-stop
  - id: q8
    type: mcq
    prompt: Which command prints detailed low-level JSON configuration (mounts, env, IPs) for a container or image?
    options: ["docker inspect", "docker tag", "docker commit", "docker login"]
    answer: 0
    explain: "`docker inspect` outputs full JSON metadata for Docker objects. `docker tag` only adds an image alias."
    commandRef: docker-inspect
  - id: q9
    type: mcq
    prompt: Which command starts a multi-container stack defined in `compose.yaml` in detached mode?
    options: ["docker compose up -d", "docker run compose -d", "docker network up -d", "docker volume up -d"]
    answer: 0
    explain: "`docker compose up -d` creates and starts all services in the background. `docker run` manages a single container at a time."
    commandRef: docker-compose
  - id: q10
    type: mcq
    prompt: Which command copies a file from a running container to your local host filesystem?
    options: ["docker cp api:/app/out.log ./out.log", "docker exec api:/app/out.log ./out.log", "docker pull api:/app/out.log", "docker load ./out.log"]
    answer: 0
    explain: "`docker cp` transfers files between containers and the host. `docker pull` fetches images from a registry, not container files."
    commandRef: docker-cp
status: draft
---
