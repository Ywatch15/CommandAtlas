export const analyzeWebServerLogs = {
  engine: 'pipeline-strip',
  slug: 'analyze-web-server-logs',
  title: 'Analyze Web Server Logs',
  subtitle: 'Watch raw Nginx access logs shrink into a top-offenders 5xx error report.',
  category: 'text-processing',
  stages: [
    {
      id: 'grep-5xx',
      stageNumber: 1,
      label: 'grep -E',
      sublabel: 'Filter 5xx lines',
      risk: 'safe',
      command: "grep -E '\" 5[0-9]{2} ' /var/log/nginx/access.log",
      inputSample:
        '10.0.1.4 - - [06/Dec] "GET /health HTTP/2" 200 18\n10.0.1.9 - - [06/Dec] "POST /api/pay HTTP/2" 502 150\n10.0.1.8 - - [06/Dec] "GET /api/cart HTTP/2" 504 167\n10.0.1.2 - - [06/Dec] "POST /api/pay HTTP/2" 502 150\n10.0.1.7 - - [06/Dec] "GET / HTTP/2" 200 4120',
      outputSample:
        '10.0.1.9 - - [06/Dec] "POST /api/pay HTTP/2" 502 150\n10.0.1.8 - - [06/Dec] "GET /api/cart HTTP/2" 504 167\n10.0.1.2 - - [06/Dec] "POST /api/pay HTTP/2" 502 150',
      output:
        '10.0.1.9 - - [06/Dec] "POST /api/pay HTTP/2" 502 150\n10.0.1.8 - - [06/Dec] "GET /api/cart HTTP/2" 504 167\n10.0.1.2 - - [06/Dec] "POST /api/pay HTTP/2" 502 150',
      explanation:
        'Filtering first shrinks multi-gigabyte logs dramatically so awk and sort only process real HTTP 5xx server errors.',
      whatToLookFor:
        'Matching `" 5[0-9]{2} ` (with the leading quote + space) anchors strictly to the HTTP status column instead of matching random 500s in byte counts or URLs.',
    },
    {
      id: 'awk-fields',
      stageNumber: 2,
      label: 'awk',
      sublabel: 'Extract status & path',
      risk: 'safe',
      command: "awk '{print $9, $7}'",
      inputSample:
        '10.0.1.9 - - [06/Dec] "POST /api/pay HTTP/2" 502 150\n10.0.1.8 - - [06/Dec] "GET /api/cart HTTP/2" 504 167\n10.0.1.2 - - [06/Dec] "POST /api/pay HTTP/2" 502 150',
      outputSample: '502 /api/pay\n504 /api/cart\n502 /api/pay',
      output: '502 /api/pay\n504 /api/cart\n502 /api/pay',
      explanation:
        'Extracts only HTTP status ($9) and request path ($7) in Combined Log Format, stripping unique timestamps and client IPs so identical errors can be grouped.',
      whatToLookFor:
        'Verify the first column is a 3-digit status code and the second starts with `/`; if your proxy prepends a hostname field, shift $9/$7 by +1.',
    },
    {
      id: 'sort-group',
      stageNumber: 3,
      label: 'sort',
      sublabel: 'Align duplicates',
      risk: 'safe',
      command: 'sort',
      inputSample: '502 /api/pay\n504 /api/cart\n502 /api/pay',
      outputSample: '502 /api/pay\n502 /api/pay\n504 /api/cart',
      output: '502 /api/pay\n502 /api/pay\n504 /api/cart',
      explanation:
        'Orders identical STATUS PATH pairs so they sit immediately adjacent in the stream.',
      whatToLookFor:
        'uniq only collapses consecutive identical lines—if you ever see the same endpoint appear twice in your final report, you forgot this sort stage.',
    },
    {
      id: 'uniq-count',
      stageNumber: 4,
      label: 'uniq -c | sort -nr',
      sublabel: 'Count & rank',
      risk: 'safe',
      command: 'uniq -c | sort -nr',
      inputSample: '502 /api/pay\n502 /api/pay\n504 /api/cart',
      outputSample: '      2 502 /api/pay\n      1 504 /api/cart',
      output: '   1482 502 /api/pay\n    319 504 /api/cart\n     12 500 /api/auth',
      explanation:
        'uniq -c prefixes every unique entry with its occurrence count, and sort -nr ranks the highest-frequency offenders at the top.',
      whatToLookFor:
        'A single dominant 502/504 route (e.g., 1482 hits on /api/pay) points to one failing upstream microservice rather than a site-wide Nginx outage.',
    },
    {
      id: 'head-top',
      stageNumber: 5,
      label: 'head -n 15',
      sublabel: 'Top 15 summary',
      risk: 'safe',
      command: 'head -n 15',
      inputSample:
        '   1482 502 /api/pay\n    319 504 /api/cart\n     12 500 /api/auth\n      1 500 /legacy',
      outputSample: '   1482 502 /api/pay\n    319 504 /api/cart\n     12 500 /api/auth',
      output: '   1482 502 /api/pay\n    319 504 /api/cart\n     12 500 /api/auth',
      explanation:
        'Caps output to the top 15 failing routes so you get an instant, paste-ready incident summary.',
      whatToLookFor:
        "Swap awk '{print $9, $7}' for awk '{print $1}' in Stage 2 to rank the top abusive client IPs hitting your server instead.",
    },
  ],
};
