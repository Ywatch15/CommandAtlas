---
slug: test-an-api-from-the-terminal
title: Test an API From the Terminal
category: networking
difficulty: beginner
tags: [api, curl, jq, json, http]
estimatedTime: 5 minutes
prerequisites: []
steps:
  - command: curl
    note: Send a GET request with headers visible to confirm HTTP status, content type, and raw response.
  - command: jq
    note: Format and filter the JSON response body cleanly to inspect nested fields.
  - command: curl
    note: Send an authenticated JSON POST request and verify the response status and payload.
relatedWorkflows: [debug-a-dns-problem, diagnose-no-internet, capture-and-inspect-traffic]
status: draft
---

## Overview
Testing an HTTP API from the command line is faster than opening a browser or GUI client and makes requests easy to reproduce in bug reports or scripts. This workflow inspects raw HTTP status and headers first, filters the JSON body with `jq`, and sends a structured `POST` request with custom headers. Targets Linux, macOS, and Windows shells (in Windows PowerShell 5.1, call `curl.exe` explicitly); requires `curl` and `jq`.

## Workflow Execution

### Step 1: Check status code and headers with `curl`
```bash
curl -i -sS https://httpbin.org/json
```
Sends an HTTP `GET` request, hides the progress meter while still showing errors (`-sS`), and prints the HTTP status line (`HTTP/2 200`), all response headers (`content-type: application/json`), and the raw body.

Always run with `-i` first before piping into a JSON parser. If an endpoint returns a `301` redirect, `401 Unauthorized`, or `502 Bad Gateway` HTML page, seeing the status line and headers immediately explains why a parser would fail.

### Step 2: Pretty-print and query the JSON body with `jq`
```bash
curl -fsS https://httpbin.org/json | jq '{title: .slideshow.title, slide_count: (.slideshow.slides | length)}'
```
Fails cleanly on HTTP 4xx/5xx responses (`-f`) and pipes the JSON body into `jq`, which formats the output and extracts just the `title` and `slide_count` fields. Pass plain `jq .` when you want the entire payload syntax-highlighted and indented.

Filtering with `jq` turns a minified multi-kilobyte response into the exact two or three fields you care about, making API debugging and assertions fast and readable.

### Step 3: Send a JSON `POST` payload with `curl`
```bash
curl -sS -w "\nHTTP %{http_code}\n" -X POST https://httpbin.org/post \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer ${API_TOKEN:-demo-token}" \
  -d '{"service":"billing","action":"ping"}'
```
Sends a JSON `POST` request with explicit `Content-Type` and `Authorization` headers (reading the token from an environment variable rather than hardcoding a real secret), prints the response body, and appends the final HTTP status code via `-w`.

Testing write endpoints last—after confirming reachability and response schema with `GET`—verifies authentication, JSON serialization, and server-side validation in one repeatable command. Pipe the output into `jq .` (without `-w`) when you want to inspect the returned JSON cleanly.

## References
- [curl command reference](/command/curl)
- [jq command reference](/command/jq)
