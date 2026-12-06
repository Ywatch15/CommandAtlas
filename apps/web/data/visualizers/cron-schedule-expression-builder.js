export const cronScheduleExpressionBuilder = {
  engine: 'matrix-sim',
  slug: 'cron-schedule-expression-builder',
  title: 'Cron Schedule Expression Visualizer',
  subtitle:
    'Decode the 5 cron fields (minute, hour, day, month, weekday) across real production schedules.',
  category: 'cron',
  presets: [
    {
      id: 'cron-daily-backup',
      label: '30 2 * * * (Daily 02:30)',
      risk: 'safe',
      summaryMetric: 'Every day at 02:30 AM server timezone',
      command:
        '30 2 * * * /usr/bin/tar -czf /home/alex/backups/app-$(/usr/bin/date +\\%F).tar.gz /srv/app >> /home/alex/backups/backup.log 2>&1',
      output:
        'Schedule: 30 2 * * * (minute=30, hour=2)\nNext runs: Tomorrow 02:30, +2d 02:30, +3d 02:30\nVerify daemon: systemctl is-active cron || systemctl is-active crond',
      explanation:
        'Standard off-peak nightly backup schedule using absolute binary paths (`/usr/bin/tar`, `/usr/bin/date`) and log redirection (`>> backup.log 2>&1`).',
      whatToLookFor:
        'Always escape `%` as `\\%` inside `crontab` (unescaped `%` is treated as a newline by cron) and verify your server timezone with `timedatectl`.',
      cells: [
        { title: 'Minute (0-59)', value: '30', active: true },
        { title: 'Hour (0-23)', value: '2 (02:00)', active: true },
        { title: 'Day of Month', value: '* (Every)', active: false },
        { title: 'Month', value: '* (Every)', active: false },
        { title: 'Weekday (0-6)', value: '* (Every)', active: false },
      ],
    },
    {
      id: 'cron-every-15m',
      label: '*/15 * * * * (Every 15m)',
      risk: 'safe',
      summaryMetric: 'At :00, :15, :30, :45 of every hour',
      command:
        '*/15 * * * * /usr/bin/flock -n /tmp/healthcheck.lock /usr/local/bin/healthcheck.sh >> /var/log/healthcheck.log 2>&1',
      output:
        'Schedule: */15 * * * *\nNext runs: 00:00, 00:15, 00:30, 00:45\nLock guard: flock -n skips overlapping runs if previous job hangs',
      explanation:
        'Step syntax (`*/15`) runs a monitor or sync 4 times per hour; wrapping with `flock -n` prevents overlapping piles of hung jobs if one run takes >15 minutes.',
      whatToLookFor:
        'Watch `grep CRON /var/log/syslog` (or `journalctl -u cron -n 20`) to verify cron triggered the command at `:00`, `:15`, `:30`, `:45`.',
      cells: [
        { title: 'Minute (0-59)', value: '*/15', active: true },
        { title: 'Hour (0-23)', value: '* (Every)', active: false },
        { title: 'Day of Month', value: '* (Every)', active: false },
        { title: 'Month', value: '* (Every)', active: false },
        { title: 'Weekday (0-6)', value: '* (Every)', active: false },
      ],
    },
    {
      id: 'cron-weekdays',
      label: '0 9 * * 1-5 (Weekdays 9 AM)',
      risk: 'safe',
      summaryMetric: 'Monday through Friday at 09:00',
      command: '0 9 * * 1-5 /usr/local/bin/send-digest.sh >> /var/log/digest.log 2>&1',
      output:
        'Schedule: 0 9 * * 1-5\nNext runs: Mon 09:00, Tue 09:00, Wed 09:00, Thu 09:00, Fri 09:00\nSkipped: Saturday (6), Sunday (0/7)',
      explanation:
        'Range `1-5` in the 5th field restricts execution strictly to business days (`0` and `7` both mean Sunday).',
      whatToLookFor:
        'Avoid setting BOTH Day-of-Month (field 3) and Weekday (field 5) to non-`*` values—standard cron ORs them together rather than ANDing them.',
      cells: [
        { title: 'Minute (0-59)', value: '0', active: true },
        { title: 'Hour (0-23)', value: '9 (09:00)', active: true },
        { title: 'Day of Month', value: '* (Every)', active: false },
        { title: 'Month', value: '* (Every)', active: false },
        { title: 'Weekday (0-6)', value: '1-5 (Mon-Fri)', active: true },
      ],
    },
    {
      id: 'cron-monthly',
      label: '0 4 1 * * (1st of Month)',
      risk: 'caution',
      summaryMetric: 'Day 1 of every month at 04:00 AM',
      command: '0 4 1 * * /usr/local/bin/archive-monthly-logs.sh >> /var/log/archive.log 2>&1',
      output:
        'Schedule: 0 4 1 * *\nNext runs: Jan 1 04:00, Feb 1 04:00, Mar 1 04:00\nTip: Test once 2 minutes ahead before leaving it on monthly cadence',
      explanation:
        'Runs once per month on day `1` at `04:00` AM for log archiving, billing rollups, or certificate renewal audits.',
      whatToLookFor:
        'Always verify monthly jobs by temporarily scheduling 2 minutes ahead and inspecting `tail -n 30 /var/log/archive.log`, then restoring `0 4 1 * *`.',
      cells: [
        { title: 'Minute (0-59)', value: '0', active: true },
        { title: 'Hour (0-23)', value: '4 (04:00)', active: true },
        { title: 'Day of Month', value: '1 (1st)', active: true },
        { title: 'Month', value: '* (Every)', active: false },
        { title: 'Weekday (0-6)', value: '* (Every)', active: false },
      ],
    },
  ],
};
