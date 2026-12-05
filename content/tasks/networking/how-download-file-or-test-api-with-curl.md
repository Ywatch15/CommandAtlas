---
slug: how-download-file-or-test-api-with-curl
question: How do I download a file or test an HTTP API endpoint right from the terminal?
alsoAsked:
- download file from url with curl
- test REST API GET and POST with curl
- curl follow redirects and save file -fSL -O
- send JSON POST request with curl header
- curl not working in powershell alias fix
- resume interrupted download with curl -C -
- test HTTP endpoint from terminal linux macos windows
category: networking
difficulty: beginner
platforms: [any]
commands: [curl]
relatedTasks: [how-inspect-http-response-headers-and-redirects, how-check-ssl-tls-certificate-expiration, how-test-if-specific-tcp-port-is-open]
status: draft
---

## Short answer
Use `curl -fSL -o <file> <url>` to download a file reliably (following redirects and failing on HTTP 4xx/5xx errors), or pass `-X POST`, `-H`, and `-d` to test API endpoints.
- **Any shell:** `curl -fSL -o release.tar.gz https://example.com/release.tar.gz`

## Platforms

### Any shell
#### Steps
1. Download a file while following redirects (`-L`), failing loudly on HTTP 4xx/5xx errors (`-f`), and showing errors without noisy meter clutter (`-sS` or `-S`):
   ```bash
   curl -fSL -o archive.tar.gz https://example.com/archive.tar.gz
   ```
   > Saves the downloaded file to `archive.tar.gz` instead of writing a 404 HTML page if the URL is broken.
2. Test a GET API endpoint and include response status/headers with `-i`:
   ```bash
   curl -i -sS https://httpbin.org/get
   ```
   > Prints the HTTP status line, response headers, a blank line and the response body.
3. Send a JSON `POST` request with a `Content-Type` header:
   ```bash
   curl -sS -X POST https://httpbin.org/post -H "Content-Type: application/json" -d '{"name":"alex","role":"dev"}'
   ```
   > Sends the JSON payload and prints the server's response body.
#### Variations
- Keep the server's filename automatically (`-O`): `curl -fSLO https://example.com/release.tar.gz`
- Resume an interrupted large download: `curl -fSL -C - -o bigfile.iso https://example.com/bigfile.iso`
- Send a Bearer authentication token header: `curl -sS -H "Authorization: Bearer $API_TOKEN" https://api.example.com/me`
#### Shell differences
- **Windows PowerShell 5.1:** Plain `curl` is an alias for `Invoke-WebRequest` and rejects standard `curl` flags—always invoke `curl.exe` explicitly in PowerShell.
- **Windows Command Prompt:** cmd does not treat single quotes (`'...'`) as string delimiters; use double quotes around JSON and escape inner quotes (`-d "{\"name\":\"alex\"}"`), or put the JSON in a file and pass `-d @payload.json`.
#### Gotchas
- Without `-L`, `curl` stops at `301`/`302` redirects and downloads an empty or redirect-notice body instead of the target file.

## How it works
`curl` opens a direct TCP/TLS connection using `libcurl`, builds the exact HTTP method, headers and body you specify, and streams the server's response straight to stdout (or to disk with `-o`/`-O`).

## Common mistakes
- **Any platform:** Downloading with `curl -O <url>` without `-fL`, which silently saves an HTML `302 Found` or `404 Not Found` page under a `.tar.gz` filename.
- **Windows PowerShell:** Running `curl -X POST ...` in Windows PowerShell 5.1 and getting parameter errors because `curl` resolves to `Invoke-WebRequest`; run `curl.exe` instead.
- **Any platform:** Piping `curl -sS <url> | bash` without inspecting the script first—**warning:** executing remote scripts blindly gives the server full control of your account. Download the file with `-o`, read it, and only then run it.

## See also
- [curl](/command/curl)
- [How do I inspect raw HTTP status codes, response headers, and redirect chains for a URL?](/how/how-inspect-http-response-headers-and-redirects)
- [How do I inspect a website's SSL/TLS certificate, subject names, and expiration date from the terminal?](/how/how-check-ssl-tls-certificate-expiration)
