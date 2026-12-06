export const systemdServiceLifecycleStates = {
  engine: 'state-map',
  slug: 'systemd-service-lifecycle-states',
  title: 'systemd Service Lifecycle & Reload States',
  subtitle:
    'Understand inactive, active, reload vs restart, enable-at-boot, and failed crash loops.',
  category: 'linux',
  states: [
    { id: 'inactive', label: 'inactive (dead)', sublabel: 'Stopped cleanly' },
    { id: 'active', label: 'active (running)', sublabel: 'Healthy Main PID' },
    { id: 'reloading', label: 'reloading', sublabel: 'Zero-downtime SIGHUP' },
    { id: 'failed', label: 'failed', sublabel: 'Non-zero exit / OOM' },
  ],
  transitions: [
    {
      id: 'enable-now',
      fromState: 'inactive',
      toState: 'active',
      reversible: true,
      label: 'Start Now & Enable on Boot',
      sublabel: 'systemctl enable --now',
      risk: 'caution',
      command:
        'sudo systemctl enable --now myapp.service && systemctl is-active myapp.service && systemctl is-enabled myapp.service',
      output:
        'Created symlink /etc/systemd/system/multi-user.target.wants/myapp.service → /etc/systemd/system/myapp.service.\nactive\nenabled',
      explanation:
        'Starts the service immediately AND creates the boot symlink in one command (plain `systemctl start` stops surviving after the next reboot).',
      whatToLookFor:
        'Confirm both `active` and `enabled` print with exit code `0`; use `systemctl disable --now` later to stop and remove boot startup cleanly.',
    },
    {
      id: 'reload-config',
      fromState: 'active',
      toState: 'reloading',
      reversible: true,
      label: 'Reload Config Without Dropping Traffic',
      sublabel: 'systemctl reload nginx',
      risk: 'safe',
      command:
        'sudo nginx -t && sudo systemctl reload nginx.service && systemctl show -p MainPID,ActiveState nginx.service',
      output:
        'nginx: the configuration file /etc/nginx/nginx.conf syntax is ok\nnginx: configuration file /etc/nginx/nginx.conf test is successful\nMainPID=912\nActiveState=active',
      explanation:
        'Executes the unit’s `ExecReload` hook (typically `SIGHUP`) so active client connections stay open while workers pick up updated configs.',
      whatToLookFor:
        'Validate syntax (`nginx -t`, `sshd -t`) before reloading and confirm `MainPID` stays unchanged—if a service does not support reload, `systemctl reload-or-restart` falls back safely.',
    },
    {
      id: 'daemon-reload-restart',
      fromState: 'active',
      toState: 'active',
      reversible: true,
      label: 'Apply Edited Unit File Changes',
      sublabel: 'daemon-reload && restart',
      risk: 'caution',
      command:
        'sudo systemctl daemon-reload && sudo systemctl restart myapp.service && systemctl status myapp.service --no-pager -n 5',
      output:
        '● myapp.service - My Production API\n     Loaded: loaded (/etc/systemd/system/myapp.service; enabled)\n     Active: active (running) since Sun 2026-12-06 23:02:18 IST; 1s ago\n   Main PID: 31402 (node)',
      explanation:
        'Reloads edited `.service` unit files from disk into systemd’s in-memory graph, then restarts the service so new `Environment=`, `MemoryMax=`, or `ExecStart=` changes take effect.',
      whatToLookFor:
        "If `systemctl status` prints `Warning: The unit file... changed on disk. Run 'systemctl daemon-reload'`, your unit edits are not active yet until you run `daemon-reload`.",
    },
    {
      id: 'inspect-reset-failed',
      fromState: 'failed',
      toState: 'inactive',
      reversible: true,
      label: 'Read Crash Journal & Clear Failed State',
      sublabel: 'journalctl -u && reset-failed',
      risk: 'safe',
      command:
        'sudo journalctl -u myapp.service -n 40 --no-pager && sudo systemctl reset-failed myapp.service',
      output:
        "Dec 06 23:00:11 srv-01 myapp[30811]: FATAL EADDRINUSE: address already in use :::8080\nDec 06 23:00:11 srv-01 systemd[1]: myapp.service: Start request repeated too quickly.\nDec 06 23:00:11 srv-01 systemd[1]: Failed with result 'start-limit-hit'.",
      explanation:
        'Always read `journalctl -u` before restarting a failed unit so you fix the root cause, then clear `start-limit-hit` counters with `reset-failed` before starting again.',
      whatToLookFor:
        'After fixing the underlying bug and running `reset-failed`, run `sudo systemctl start myapp.service` and confirm `systemctl --failed` returns `0 loaded units listed`.',
    },
  ],
};
