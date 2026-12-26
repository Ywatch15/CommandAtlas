---
command: docker-run
base: docker run
style: posix
platforms: [any]
source: authored
safety: null
status: draft
arguments:
  - id: image
    label: Container image
    placeholder: nginx:alpine
    required: true
    position: 0
    explain: Image name and optional tag to launch.
    quote: auto
options:
  - id: detach
    flag: -d
    long: --detach
    label: Run in background
    explain: Start the container detached and print its container ID.
    group: Lifecycle
    exclusiveGroup: run-mode
    takesValue: false
    requires: []
    conflictsWith: [interactive, tty]
    danger: null
  - id: interactive
    flag: -i
    long: --interactive
    label: Keep STDIN open
    explain: Keep standard input attached for interactive shells or piped input.
    group: Lifecycle
    takesValue: false
    requires: []
    conflictsWith: [detach]
    danger: null
  - id: tty
    flag: -t
    long: --tty
    label: Allocate pseudo-TTY
    explain: Connect a terminal interface to the container stdout (commonly paired with -i).
    group: Lifecycle
    takesValue: false
    requires: []
    conflictsWith: [detach]
    danger: null
  - id: rm
    flag: null
    long: --rm
    label: Remove container on exit
    explain: Automatically delete the container filesystem when its main process exits.
    group: Lifecycle
    takesValue: false
    requires: []
    conflictsWith: []
    danger: "Deletes the container and any non-volume data inside it as soon as the process stops."
  - id: name
    flag: null
    long: --name
    label: Container name
    explain: Assign a readable name instead of a random generated name.
    group: Identity
    takesValue: true
    valueLabel: Name
    valuePlaceholder: web-server
    joiner: space
    requires: []
    conflictsWith: []
    danger: null
  - id: publish
    flag: -p
    long: --publish
    label: Publish host:container port
    explain: Expose a container port on a host port; repeat to map multiple ports.
    group: Networking
    takesValue: true
    repeatable: true
    valueLabel: Port mapping
    valuePlaceholder: "8080:80"
    joiner: space
    requires: []
    conflictsWith: []
    danger: null
  - id: volume
    flag: -v
    long: --volume
    label: Mount volume or bind path
    explain: Mount a host directory or named volume into the container; repeat for multiple mounts.
    group: Storage
    takesValue: true
    repeatable: true
    valueLabel: Volume mapping
    valuePlaceholder: "/host/data:/app/data"
    joiner: space
    requires: []
    conflictsWith: []
    danger: null
  - id: env
    flag: -e
    long: --env
    label: Environment variable
    explain: Pass a KEY=VALUE runtime variable into the container; repeat for multiple variables.
    group: Identity
    takesValue: true
    repeatable: true
    valueLabel: KEY=VALUE
    valuePlaceholder: "NODE_ENV=production"
    joiner: space
    requires: []
    conflictsWith: []
    danger: null
  - id: network
    flag: null
    long: --network
    label: Docker network
    explain: Attach the container to a custom bridge, host, or none network.
    group: Networking
    takesValue: true
    valueLabel: Network
    valuePlaceholder: bridge
    joiner: space
    requires: []
    conflictsWith: []
    danger: null
  - id: restart
    flag: null
    long: --restart
    label: Restart policy
    explain: Configure automatic restarts on failure or daemon startup.
    group: Lifecycle
    takesValue: true
    choices: ["no", "on-failure", "always", "unless-stopped"]
    valueLabel: Policy
    valuePlaceholder: unless-stopped
    joiner: space
    requires: []
    conflictsWith: [rm]
    danger: null
presets:
  - label: Detached web server
    values:
      detach: true
      name: web-server
      publish: ["8080:80"]
      restart: unless-stopped
      image: nginx:alpine
  - label: Disposable interactive shell
    values:
      interactive: true
      tty: true
      rm: true
      image: alpine
  - label: App with env & volume
    values:
      detach: true
      name: api
      publish: ["3000:3000"]
      volume: ["./data:/app/data"]
      env: ["NODE_ENV=production"]
      image: my-api:latest
examples:
  - values:
      detach: true
      name: web-server
      publish: ["8080:80"]
      restart: unless-stopped
      image: nginx:alpine
    expect: "docker run -d --name web-server -p 8080:80 --restart unless-stopped nginx:alpine"
  - values:
      interactive: true
      tty: true
      rm: true
      image: alpine
    expect: "docker run -it --rm alpine"
  - values:
      detach: true
      name: api
      publish: ["3000:3000"]
      volume: ["./data:/app/data"]
      env: ["NODE_ENV=production"]
      image: my-api:latest
    expect: "docker run -d --name api -p 3000:3000 -v ./data:/app/data -e NODE_ENV=production my-api:latest"
---
