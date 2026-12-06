export const httpStatusAndRedirectTracer = {
  engine: 'matrix-sim',
  slug: 'http-status-and-redirect-tracer',
  title: 'HTTP Status Codes & Redirect Chain Inspector',
  subtitle:
    'Decode 2xx, 3xx redirects, 4xx client errors, and 5xx upstream gateway failures with curl.',
  category: 'networking',
  presets: [
    {
      id: 'http-3xx',
      label: '301 / 302 · Redirect Chain',
      risk: 'safe',
      summaryMetric: 'Trace Every Location Hop With curl -sSIL',
      command: 'curl -sSIL http://example.com | grep -iE "^(HTTP/|location:|cache-control:)"',
      output:
        'HTTP/1.1 301 Moved Permanently\nlocation: https://example.com/\nHTTP/2 302\nlocation: https://www.example.com/\nHTTP/2 200\ncache-control: max-age=600',
      explanation:
        'Without `-L`, `curl` stops at the first `301`/`302` hop and prints an empty body. Adding `-I -L` traces every redirect hop down to the final `200` headers.',
      whatToLookFor:
        'Watch for infinite `http -> https -> http` redirect loops (common behind load balancers missing `X-Forwarded-Proto`) or `405 Method Not Allowed` on `HEAD` (switch to `curl -sSL -D - -o /dev/null`).',
      cells: [
        { title: '301 / 308', value: 'Permanent (Cached)', active: true },
        { title: '302 / 307', value: 'Temporary Redirect', active: true },
        { title: 'Key Header', value: 'Location: <url>', active: true },
        { title: 'curl Flag', value: '-L (follow)', active: true },
      ],
    },
    {
      id: 'http-4xx',
      label: '401 / 403 / 404 · Client Errors',
      risk: 'caution',
      summaryMetric: 'Auth, Permission, Rate Limit, or Path Mismatch',
      command:
        'curl -i -sS -H "Authorization: Bearer $API_TOKEN" https://api.example.com/v1/orders',
      output:
        'HTTP/2 403\ncontent-type: application/json\nwww-authenticate: Bearer error="insufficient_scope"\n\n{"error":"insufficient_scope","required":"orders:read"}',
      explanation:
        '`401` means missing/invalid credentials; `403` means credentials were accepted but lack permission (or WAF blocked the IP); `404` means wrong route; `429` means rate-limited.',
      whatToLookFor:
        'Inspect `WWW-Authenticate`, `Retry-After` (on 429), and the JSON error body—`-i` prints headers alongside the response body so you never miss auth clues.',
      cells: [
        { title: '401 Unauthorized', value: 'Missing/expired token', active: true },
        { title: '403 Forbidden', value: 'Denied by policy/WAF', active: true },
        { title: '404 Not Found', value: 'Bad path / route', active: true },
        { title: '429 Too Many', value: 'Check Retry-After', active: true },
      ],
    },
    {
      id: 'http-5xx',
      label: '502 / 503 / 504 · Gateway Errors',
      risk: 'destructive',
      summaryMetric: 'Backend Down, Overloaded, or Timed Out',
      command:
        'curl -sSL -o /dev/null -w "status=%{http_code} dns=%{time_namelookup}s connect=%{time_connect}s ttfb=%{time_starttransfer}s total=%{time_total}s\\n" https://api.example.com/health',
      output: 'status=504 dns=0.008s connect=0.014s ttfb=30.018s total=30.019s',
      explanation:
        '`502` means the proxy got a refused/invalid reply from the upstream app; `503` means zero healthy backends are available; `504` means the upstream exceeded the proxy timeout.',
      whatToLookFor:
        'Fast `connect=0.014s` + `ttfb=30.018s` (hitting an exact 30s/60s boundary) proves the reverse proxy is reachable and the backend app or database hung.',
      cells: [
        { title: '500 Internal', value: 'App crash / exception', active: true },
        { title: '502 Bad Gateway', value: 'Upstream refused/reset', active: true },
        { title: '503 Unavailable', value: '0 Ready pods/backends', active: true },
        { title: '504 Timeout', value: 'Upstream hung > limit', active: true },
      ],
    },
  ],
};
