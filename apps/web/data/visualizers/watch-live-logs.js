export const watchLiveLogs = {
  engine: 'pipeline-strip',
  slug: 'watch-live-logs',
  title: 'Watch Live Logs and Filter Errors',
  subtitle:
    'Stream active logs across rotations, filter without buffering lag, and track error rates.',
  category: 'linux',
  stages: [
    {
      id: 'tail-follow',
      stageNumber: 1,
      label: 'tail -n 50 -F',
      sublabel: 'Follow live & rotate',
      risk: 'safe',
      command: 'tail -n 50 -F /var/log/myapp/app.log',
      inputSample: '/var/log/myapp/app.log (active live writes)',
      outputSample:
        '22:45:01 INFO  GET /health 200 1ms\n22:45:02 WARN  db pool 90% full (18/20)\n22:45:03 ERROR db timeout after 3000ms req_id=9f8a\n22:45:03 INFO  GET /metrics 200 2ms',
      output:
        '22:45:01 INFO  GET /health 200 1ms\n22:45:02 WARN  db pool 90% full (18/20)\n22:45:03 ERROR db timeout after 3000ms req_id=9f8a\n22:45:03 INFO  GET /metrics 200 2ms',
      explanation:
        'Streams the last 50 lines and continues following by filename (`-F`), automatically re-opening `app.log` if `logrotate` renames and recreates it mid-incident.',
      whatToLookFor:
        'Uppercase `-F` prints `tail: app.log has been replaced; following end of new file` on rotation, whereas lowercase `-f` silently stalls on the old inode.',
    },
    {
      id: 'grep-buffered',
      stageNumber: 2,
      label: 'grep --line-buffered',
      sublabel: 'Filter noise live',
      risk: 'safe',
      command:
        'tail -n 50 -F /var/log/myapp/app.log | grep --line-buffered -iE "error|warn|exception|fatal"',
      inputSample: 'High-volume INFO + WARN + ERROR mixed stream',
      outputSample:
        '22:45:02 WARN  db pool 90% full (18/20)\n22:45:03 ERROR db timeout after 3000ms req_id=9f8a',
      output:
        '22:45:02 WARN  db pool 90% full (18/20)\n22:45:03 ERROR db timeout after 3000ms req_id=9f8a',
      explanation:
        'Strips noisy `INFO`/`DEBUG` traffic while `--line-buffered` flushes every matching error immediately instead of waiting for a 4 KB pipe buffer to fill.',
      whatToLookFor:
        'Grab the correlation/request ID (`req_id=9f8a`) from the error line so you can inspect the full request lifecycle in Stage 3.',
    },
    {
      id: 'less-context',
      stageNumber: 3,
      label: 'less +G',
      sublabel: 'Scroll back context',
      risk: 'safe',
      command: 'less +G /var/log/myapp/app.log',
      inputSample: 'Multi-GB log file (jumped immediately to EOF)',
      outputSample:
        '22:45:01 INFO  req_id=9f8a POST /checkout user=412\n22:45:02 WARN  db pool 90% full (18/20)\n22:45:03 ERROR db timeout after 3000ms req_id=9f8a  <-- ?ERROR\n    at Pool.query (/app/db.js:84:15)',
      output:
        '22:45:01 INFO  req_id=9f8a POST /checkout user=412\n22:45:02 WARN  db pool 90% full (18/20)\n22:45:03 ERROR db timeout after 3000ms req_id=9f8a\n    at Pool.query (/app/db.js:84:15)',
      explanation:
        'Opens huge files instantly at the bottom (`+G`) without loading them into RAM. Type `?ERROR` to search backward, `n` for older hits, and `Shift+F` to follow live.',
      whatToLookFor:
        'Read the 5–10 lines *above* the error (often `WARN` or `INFO` lines) to see what request or resource exhaustion triggered the failure.',
    },
    {
      id: 'watch-rate',
      stageNumber: 4,
      label: 'watch -n 5 -d',
      sublabel: 'Track error trend',
      risk: 'safe',
      command: 'watch -n 5 -d \'tail -n 500 /var/log/myapp/app.log | grep -icE "error|exception"\'',
      inputSample: 'Rolling 500-line tail sampled every 5 seconds',
      outputSample:
        'Every 5.0s: tail -n 500 /var/log/myapp/app.log | grep -icE "error|exception"\n\n14   (down from 68 -> 42 -> 14 after rollback)',
      output: 'Every 5.0s: tail -n 500 /var/log/myapp/app.log | grep -icE "error|exception"\n\n14',
      explanation:
        'Re-runs the error count every 5 seconds and highlights numeric changes (`-d`) so you see immediately whether a fix or rollback is working.',
      whatToLookFor:
        'A steady drop toward `0` confirms recovery; a rising count after a fix indicates the root cause is still active.',
    },
  ],
};
