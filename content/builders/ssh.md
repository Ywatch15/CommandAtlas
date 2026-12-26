---
command: ssh
base: ssh
style: posix
platforms: [any]
source: authored
safety: null
status: draft
arguments:
  - id: destination
    label: User and host
    placeholder: deploy@example.com
    required: true
    position: 0
    explain: Remote host in user@hostname or hostname format.
    quote: auto
options:
  - id: no-command
    flag: -N
    long: null
    label: No remote shell (tunnel only)
    explain: Skip opening a remote shell; use with -L, -R, or -D for port forwarding.
    group: Forwarding
    takesValue: false
    requires: []
    conflictsWith: []
    danger: null
  - id: background
    flag: -f
    long: null
    label: Run in background
    explain: Send SSH to the background right before starting the tunnel.
    group: Forwarding
    takesValue: false
    requires: [no-command]
    conflictsWith: []
    danger: null
  - id: verbose
    flag: -v
    long: null
    label: Verbose connection debug
    explain: Print handshake, key negotiation, and auth debugging output.
    group: Diagnostics
    takesValue: false
    requires: []
    conflictsWith: []
    danger: null
  - id: port
    flag: -p
    long: null
    label: Remote SSH port
    explain: Connect to a non-default SSH port (default is 22).
    group: Connection
    takesValue: true
    valueType: number
    valueLabel: Port
    valuePlaceholder: "2222"
    joiner: space
    requires: []
    conflictsWith: []
    danger: null
  - id: identity
    flag: -i
    long: null
    label: Private key file
    explain: Authenticate using this specific private identity key file.
    group: Connection
    takesValue: true
    valueType: path
    valueLabel: Key path
    valuePlaceholder: ~/.ssh/id_ed25519
    joiner: space
    requires: []
    conflictsWith: []
    danger: null
  - id: jump
    flag: -J
    long: null
    label: Jump host (bastion)
    explain: Route the SSH connection transparently through a bastion host.
    group: Connection
    takesValue: true
    valueLabel: Bastion host
    valuePlaceholder: bastion@jump.internal
    joiner: space
    requires: []
    conflictsWith: []
    danger: null
  - id: local-forward
    flag: -L
    long: null
    label: Local port forward
    explain: Forward local_port:target_host:target_port through the remote server.
    group: Forwarding
    takesValue: true
    valueLabel: Mapping
    valuePlaceholder: "5432:db.internal:5432"
    joiner: space
    requires: []
    conflictsWith: []
    danger: null
  - id: remote-forward
    flag: -R
    long: null
    label: Reverse port forward
    explain: Expose a local service on a port bound on the remote server.
    group: Forwarding
    takesValue: true
    valueLabel: Mapping
    valuePlaceholder: "9000:localhost:3000"
    joiner: space
    requires: []
    conflictsWith: []
    danger: null
  - id: dynamic-forward
    flag: -D
    long: null
    label: Dynamic SOCKS proxy port
    explain: Open a local SOCKS proxy forwarding traffic through the SSH host.
    group: Forwarding
    takesValue: true
    valueType: number
    valueLabel: Local port
    valuePlaceholder: "1080"
    joiner: space
    requires: []
    conflictsWith: []
    danger: null
presets:
  - label: Connect with key & port
    values:
      port: "2222"
      identity: ~/.ssh/id_ed25519
      destination: deploy@server.example.com
  - label: Local DB tunnel
    values:
      no-command: true
      local-forward: "5432:db.internal:5432"
      destination: deploy@bastion.example.com
  - label: Background SOCKS proxy
    values:
      no-command: true
      background: true
      dynamic-forward: "1080"
      destination: ops@jump.example.com
examples:
  - values:
      port: "2222"
      identity: ~/.ssh/id_ed25519
      destination: deploy@server.example.com
    expect: "ssh -p 2222 -i ~/.ssh/id_ed25519 deploy@server.example.com"
  - values:
      no-command: true
      local-forward: "5432:db.internal:5432"
      destination: deploy@bastion.example.com
    expect: "ssh -N -L 5432:db.internal:5432 deploy@bastion.example.com"
  - values:
      no-command: true
      background: true
      dynamic-forward: "1080"
      destination: ops@jump.example.com
    expect: "ssh -Nf -D 1080 ops@jump.example.com"
  - values:
      verbose: true
      jump: bastion@jump.internal
      destination: admin@10.0.1.5
    expect: "ssh -v -J bastion@jump.internal admin@10.0.1.5"
---
