---
slug: how-inspect-http-response-headers-and-redirects
question: How do I inspect raw HTTP status codes, response headers, and redirect chains for a URL?
alsoAsked:
- check http status code and headers with curl
- follow redirects and show headers curl -IL
- inspect http response headers from command line
- see 301 302 redirect chain for url
- curl headers only without body
category: shell-networking-kernel
difficulty: intermediate
platforms: [any]
commands: [curl]
relatedTasks: [how-check-ssl-tls-certificate-expiration, how-trace-network-hops-to-find-where-traffic-stops]
status: draft
---

## Short answer
Use `curl -I -L <url>` to follow redirects (`-L`) and display HTTP status lines and response headers (`-I`), or `curl -i <url>` to include the response body.
- **Any shell:** `curl -I -L https://example.com`

## Platforms

### Any shell
#### Steps
1. Inspect response headers and follow redirects to see each hop's status code and `Location` header:
   ```bash
   curl -I -L https://example.com
   ```
   > Prints HTTP status lines (such as `HTTP/2 301` followed by `HTTP/2 200`) and response headers for each request in the redirect chain.
2. Fetch the final page including both headers and body (`-i -L`):
   ```bash
   curl -i -L https://example.com
   ```
   > Prints response headers followed by the response body from the final destination.
#### Variations
- Print only the final HTTP status code without headers or body: `curl -s -o /dev/null -w '%{http_code}\n' -L https://example.com`
- Some servers reject `HEAD` requests (`-I`); if `-I` returns `405 Method Not Allowed`, use `curl -s -D - -o /dev/null -L https://example.com` to issue a `GET` and dump headers.
#### Shell differences
- In PowerShell, `curl` may be an alias for `Invoke-WebRequest` in Windows PowerShell unless `curl.exe` is called explicitly; use `curl.exe -I -L https://example.com` to invoke real `curl`.
- Quote URLs containing query strings (`&` or `?`) in any shell so `&` does not background a command in POSIX shells or `cmd.exe`.

## How it works
`curl` sends an HTTP request to the target URL and parses the status line and header lines returned by the server. When `-L` (`--location`) is set, `curl` inspects `3xx` redirect status codes and `Location` headers and automatically issues follow-up requests up to its redirect limit.

## Common mistakes
- **Any shell:** Using `-I` (`HEAD`) on endpoints that block or misimplement `HEAD` requests instead of falling back to `-D - -o /dev/null` (`GET`).
- **Any shell:** Passing unquoted URLs with `&` parameters in `bash`, `zsh`, or `cmd.exe`, splitting the command at `&`.

## See also
- [curl](/command/curl)
- [How do I inspect a website's SSL/TLS certificate, subject names, and expiration date from the terminal?](/how/how-check-ssl-tls-certificate-expiration)
- [A connection times out halfway—how do I trace every router hop along the path to see where packets drop?](/how/how-trace-network-hops-to-find-where-traffic-stops)
