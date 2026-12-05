---
slug: how-create-socks-proxy-over-ssh
question: How do I route my browser or CLI traffic securely through a remote machine using an SSH dynamic SOCKS5 proxy?
alsoAsked:
- create socks5 proxy with ssh -D
- route curl or browser through ssh tunnel
- ssh dynamic port forwarding proxy
- use remote server as socks proxy over ssh
- ssh -D 1080 socks5 tunnel
category: shell-networking-kernel
difficulty: advanced
platforms: [any]
commands: [ssh]
relatedTasks: [how-expose-local-dev-server-over-reverse-ssh-tunnel, how-inspect-http-response-headers-and-redirects]
status: draft
---

## Short answer
Start a local SOCKS5 listener with `ssh -N -D 1080 user@remote-host`, then point your browser or `curl --socks5-hostname 127.0.0.1:1080` at `127.0.0.1:1080`.
- **Any shell:** `ssh -N -D 1080 user@remote-host`

## Platforms

### Any shell
#### Steps
1. Open a dynamic SOCKS5 tunnel on local port `1080`:
   ```bash
   ssh -N -D 127.0.0.1:1080 user@remote-host
   ```
   > Opens a local SOCKS4/SOCKS5 proxy on `127.0.0.1:1080` without starting a remote shell (`-N`).
2. Test traffic routing through the proxy using `curl --socks5-hostname` in another terminal:
   ```bash
   curl --socks5-hostname 127.0.0.1:1080 https://ifconfig.me
   ```
   > Resolves DNS on the remote host (`--socks5-hostname`) and prints the public IP of `remote-host`.
#### Variations
- Run the tunnel in the background after authentication (`-f`): `ssh -f -N -D 127.0.0.1:1080 user@remote-host`
- Set `ALL_PROXY=socks5h://127.0.0.1:1080` in your shell environment for CLI tools that honor proxy environment variables.
#### Shell differences
- `ssh -D` works identically across Linux, macOS, PowerShell, and Command Prompt; in PowerShell, set environment variables with `$env:ALL_PROXY = "socks5h://127.0.0.1:1080"` instead of `export`.

## How it works
`ssh -D` creates a local SOCKS proxy server inside the SSH client. When a local client connects over SOCKS5, the SSH client forwards the destination host and port over the encrypted SSH channel so the remote `sshd` opens the outbound TCP connection on your behalf.

## Common mistakes
- **Any shell:** Using `--socks5` instead of `--socks5-hostname` (or forgetting remote DNS resolution in browser proxy settings), which leaks DNS queries locally instead of resolving them on the remote server.
- **Any shell:** Binding `-D 0.0.0.0:1080` on an untrusted local network, allowing other devices on your LAN to use your SSH proxy.

## See also
- [ssh](/command/ssh)
- [How do I temporarily expose a local web app running on my computer to a remote machine using reverse SSH forwarding?](/how/how-expose-local-dev-server-over-reverse-ssh-tunnel)
- [How do I inspect raw HTTP status codes, response headers, and redirect chains for a URL?](/how/how-inspect-http-response-headers-and-redirects)
