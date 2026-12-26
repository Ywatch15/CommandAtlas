---
command: curl
base: curl
style: posix
platforms: [any]
source: authored
safety: null
status: draft
arguments:
  - id: url
    label: Target URL
    placeholder: https://api.example.com/health
    required: true
    position: 0
    explain: HTTP or HTTPS URL to request.
    quote: auto
options:
  - id: silent
    flag: -s
    long: --silent
    label: Hide progress meter
    explain: Suppress the progress bar and error messages, useful when piping output into jq.
    group: Output
    takesValue: false
    requires: []
    conflictsWith: [verbose]
    danger: null
  - id: verbose
    flag: -v
    long: --verbose
    label: Show full handshake details
    explain: Print TLS handshake, sent request headers, and received response headers.
    group: Output
    takesValue: false
    requires: []
    conflictsWith: [silent]
    danger: null
  - id: include
    flag: -i
    long: --include
    label: Include response headers
    explain: Print HTTP response headers above the response body.
    group: Output
    takesValue: false
    requires: []
    conflictsWith: [head]
    danger: null
  - id: head
    flag: -I
    long: --head
    label: Fetch headers only (HEAD)
    explain: Send an HTTP HEAD request and print only the response headers.
    group: Request
    takesValue: false
    requires: []
    conflictsWith: [include, data]
    danger: null
  - id: location
    flag: -L
    long: --location
    label: Follow HTTP redirects
    explain: Automatically follow 3xx redirect responses to the final destination URL.
    group: Request
    takesValue: false
    requires: []
    conflictsWith: []
    danger: null
  - id: insecure
    flag: -k
    long: --insecure
    label: Skip TLS certificate checks
    explain: Disable SSL/TLS certificate verification for internal or self-signed endpoints.
    group: Safety
    takesValue: false
    requires: []
    conflictsWith: []
    danger: "Disables TLS verification and exposes the connection to interception; use only for trusted local or lab hosts."
  - id: request
    flag: -X
    long: --request
    label: HTTP method
    explain: Specify the HTTP method such as GET, POST, PUT, or DELETE.
    group: Request
    takesValue: true
    choices: [GET, POST, PUT, PATCH, DELETE]
    valueLabel: Method
    valuePlaceholder: POST
    joiner: space
    requires: []
    conflictsWith: []
    danger: null
  - id: header
    flag: -H
    long: --header
    label: Custom request header
    explain: Add an HTTP header line; repeat to send multiple headers.
    group: Headers
    takesValue: true
    repeatable: true
    valueLabel: Header
    valuePlaceholder: "Content-Type: application/json"
    joiner: space
    requires: []
    conflictsWith: []
    danger: null
  - id: data
    flag: -d
    long: --data
    label: Request body data
    explain: Send payload data in the request body (defaults to form-encoded unless a Content-Type header is set).
    group: Headers
    takesValue: true
    valueLabel: Body
    valuePlaceholder: "name=admin"
    joiner: space
    requires: []
    conflictsWith: [head]
    danger: null
  - id: output
    flag: -o
    long: --output
    label: Write response to file
    explain: Save the response body to a local file path instead of printing to stdout.
    group: Output
    takesValue: true
    valueType: path
    valueLabel: File path
    valuePlaceholder: response.json
    joiner: space
    requires: []
    conflictsWith: []
    danger: "Overwrites the target file silently if it already exists."
presets:
  - label: Inspect headers only
    values:
      head: true
      location: true
      url: https://example.com
  - label: JSON POST request
    values:
      silent: true
      request: POST
      header: ["Content-Type: application/json"]
      data: '{"status":"ok"}'
      url: https://api.example.com/items
  - label: Download file cleanly
    values:
      location: true
      output: archive.tar.gz
      url: https://example.com/archive.tar.gz
examples:
  - values:
      head: true
      location: true
      url: https://example.com
    expect: "curl -IL https://example.com"
  - values:
      silent: true
      request: POST
      header: ["Content-Type: application/json"]
      data: '{"status":"ok"}'
      url: https://api.example.com/items
    expect: "curl -s -X POST -H 'Content-Type: application/json' -d '{\"status\":\"ok\"}' https://api.example.com/items"
  - values:
      location: true
      output: archive.tar.gz
      url: https://example.com/archive.tar.gz
    expect: "curl -L -o archive.tar.gz https://example.com/archive.tar.gz"
  - values:
      verbose: true
      include: true
      url: https://api.example.com/health
    expect: "curl -vi https://api.example.com/health"
---
