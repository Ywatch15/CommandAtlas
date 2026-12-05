---
slug: how-download-file-from-url
question: How do I download a file or test an HTTP endpoint right from the terminal?
alsoAsked:
  - download file from url using curl or wget
  - curl save file with original filename
  - curl follow redirects and fail on 404
  - test REST API endpoint with curl headers
  - resume interrupted download wget or curl
  - check HTTP status code of url from terminal
  - curl vs wget linux macos
category: networking
difficulty: beginner
platforms: [ unix ]
commands: [ curl, wget ]
relatedTasks: [ how-test-network-and-port-connectivity, how-check-ssl-certificate-expiry, how-compress-and-extract-tar-gz, how-zip-and-unzip-files ]
status: draft
---

## Short answer
Use `curl -fLO <url>` to download a file while following redirects and failing cleanly on HTTP errors, or `curl -i <url>` to inspect response headers and body from an HTTP endpoint.

```bash
curl -fLO https://example.com/releases/app-v1.0.0.tar.gz
```

## Platforms

### Linux and macOS (bash, zsh)

#### Steps
1. Download a file and save it under its remote filename, following redirects (`-L`) and aborting on 4xx/5xx errors (`-f`):
   ```bash
   curl -fLO https://example.com/releases/app-v1.0.0.tar.gz
   ```
   > Displays a transfer progress meter and writes `app-v1.0.0.tar.gz` into your current directory.

2. Download a file with a custom local filename instead:
   ```bash
   curl -fL -o latest.tar.gz https://example.com/download/latest
   ```
   > Saves the downloaded response body directly to `latest.tar.gz`.

3. Inspect HTTP status codes and response headers without downloading the full body:
   ```bash
   curl -sSI -L https://example.com/health
   ```
   > Prints each redirect hop and final HTTP status line and headers (such as `HTTP/2 200` and `content-type`) while suppressing the progress bar.

#### Variations
- Download a file with `wget` and resume automatically if interrupted (pre-installed on most Linux distros; install via Homebrew on macOS): `wget -c https://example.com/releases/app-v1.0.0.tar.gz`
- Resume an interrupted `curl` download from where it left off: `curl -fL -C - -O https://example.com/releases/app-v1.0.0.tar.gz`
- Send a JSON `POST` request to test an API endpoint: `curl -sS -X POST -H "Content-Type: application/json" -d '{"name":"test"}' https://api.example.com/items`
- Print only the numeric HTTP status code (useful in health-check scripts): `curl -sS -o /dev/null -w "%{http_code}\n" https://example.com/health`

## How it works
`curl` transfers data over HTTP, HTTPS, and other protocols, writing responses to stdout by default so it works seamlessly in pipelines and API debugging. `wget` is designed specifically for file downloads—it saves directly to disk, follows redirects automatically, and supports resuming downloads cleanly.

## Common mistakes
- **Linux and macOS:** Running `curl -O <url>` without `-L` or `-f`; without `-L`, GitHub and CDN download URLs save a tiny empty redirect response instead of the file, and without `-f`, a 404 error page gets silently saved inside your `.tar.gz` file. Always combine `-fLO`.
- **Linux and macOS:** Piping untrusted URLs directly into a shell (`curl -sSL https://... | sudo bash`)—**warning:** executing remote scripts blindly can compromise your machine or fail halfway through on a dropped connection. Download the script first (`curl -fLO <url>`), inspect it with `less`, and only run it after reviewing its contents.
- **Linux and macOS:** Assuming `wget` is installed everywhere; `curl` ships by default on macOS and almost all Linux systems, whereas `wget` is absent by default on macOS and minimal container images.

## See also
- [curl](/command/curl)
- [wget](/command/wget)
- [How do I check if a remote server is reachable and whether a specific TCP port is open?](/how/how-test-network-and-port-connectivity)
- [How do I inspect a website's TLS certificate and check when it expires from the command line?](/how/how-check-ssl-certificate-expiry)
