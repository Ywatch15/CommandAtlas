export const investigateServiceFailure = {
  engine: 'decision-tree',
  slug: 'investigate-service-failure',
  title: 'Investigate a Failing systemd Service',
  subtitle: 'Move from unit state to structured journal logs and kernel OOM/security records.',
  category: 'linux',
  nodes: [
    {
      id: 'systemctl-status',
      level: 0,
      label: 'Inspect Unit State & Exit Status',
      sublabel: 'systemctl status nginx',
      risk: 'safe',
      command: 'systemctl status nginx.service --no-pager -l',
      output:
        '× nginx.service - A high performance web server and a reverse proxy server\n     Loaded: loaded (/lib/systemd/system/nginx.service; enabled)\n     Active: failed (Result: exit-code) since Sun 2026-12-06 22:05:11 IST; 14s ago\n    Process: 4102 ExecStartPre=/usr/sbin/nginx -t -q (code=exited, status=1/FAILURE)\n        CPU: 18ms',
      explanation:
        'Shows the exact unit file path, whether failure occurred in ExecStartPre (config test) or Main PID, and whether the process exited or was killed by a signal.',
      whatToLookFor:
        'status=1/FAILURE in ExecStartPre = bad config file; signal=KILL = OOM killer or external SIGKILL; Result: start-limit-hit = rapid crash loop.',
    },
    {
      id: 'journalctl-unit',
      level: 1,
      parentId: 'systemctl-status',
      branchCondition: 'status=1 / Config or App Error',
      label: 'Read Full Service Journal',
      sublabel: 'journalctl -u nginx -n 100',
      risk: 'safe',
      command: 'sudo journalctl -u nginx.service -n 100 --no-pager',
      output:
        'Dec 06 22:05:11 web-01 systemd[1]: Starting A high performance web server...\nDec 06 22:05:11 web-01 nginx[4102]: nginx: [emerg] unexpected ";" in /etc/nginx/sites-enabled/app.conf:19\nDec 06 22:05:11 web-01 nginx[4102]: nginx: configuration file /etc/nginx/nginx.conf test failed\nDec 06 22:05:11 web-01 systemd[1]: nginx.service: Control process exited, code=exited, status=1/FAILURE',
      explanation:
        'systemctl status truncates to 10 lines and often hides the root error. journalctl -u displays the complete startup sequence and exact file/line diagnostics.',
      whatToLookFor:
        'Scan upward from "Failed with result" for exact file:line syntax errors, "bind() to 0.0.0.0:80 failed (98: Address already in use)", or permission denials.',
    },
    {
      id: 'dmesg-kernel',
      level: 1,
      parentId: 'systemctl-status',
      branchCondition: 'signal=KILL / Silent Crash',
      label: 'Check Kernel OOM & Denials',
      sublabel: 'sudo dmesg -T | grep -iE',
      risk: 'safe',
      command: 'sudo dmesg -T | grep -iE "oom|killed process|nginx|denied" | tail -n 20',
      output:
        '[Sun Dec  6 22:04:58 2026] oom-kill:constraint=CONSTRAINT_NONE,task=nginx,pid=3981,uid=33\n[Sun Dec  6 22:04:58 2026] Out of memory: Killed process 3981 (nginx) total-vm:1420120kB, anon-rss:982400kB\n[Sun Dec  6 22:04:58 2026] audit: type=1400 apparmor="DENIED" operation="open" name="/srv/ssl/privkey.pem"',
      explanation:
        'Kernel OOM kills and AppArmor/SELinux security denials happen outside the daemon, so the service has no chance to log them—dmesg is often the only record.',
      whatToLookFor:
        'Timestamps matching the crash in systemctl status next to "Out of memory: Killed process" or apparmor/avc "DENIED" lines.',
    },
    {
      id: 'validate-reload',
      level: 2,
      parentId: 'journalctl-unit',
      branchCondition: 'Fix Applied',
      label: 'Validate Config & Restart Cleanly',
      sublabel: 'nginx -t && systemctl restart',
      risk: 'caution',
      command:
        'sudo nginx -t && sudo systemctl restart nginx.service && systemctl is-active nginx.service',
      output:
        'nginx: the configuration file /etc/nginx/nginx.conf syntax is ok\nnginx: configuration file /etc/nginx/nginx.conf test is successful\nactive',
      explanation:
        'Always run the daemon syntax validator before restarting so a typo never takes down an already-serving service.',
      whatToLookFor:
        '"test is successful" followed by "active" (exit code 0); if you edited the .service unit file itself, run sudo systemctl daemon-reload first.',
    },
  ],
};
