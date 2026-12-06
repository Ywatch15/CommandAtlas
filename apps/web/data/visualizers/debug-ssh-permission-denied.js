export const debugSshPermissionDenied = {
  engine: 'decision-tree',
  slug: 'debug-ssh-permission-denied',
  title: 'Debug SSH Permission Denied (publickey)',
  subtitle: 'Trace offered keys, config resolution, and remote permission checks.',
  category: 'ssh',
  nodes: [
    {
      id: 'ssh-vvv',
      level: 0,
      label: 'Trace Handshake With Verbose Mode',
      sublabel: 'ssh -vvv -o IdentitiesOnly=yes',
      risk: 'safe',
      command: 'ssh -vvv -i ~/.ssh/id_ed25519_work -o IdentitiesOnly=yes alex@203.0.113.10',
      output:
        "debug1: Authenticating to 203.0.113.10:22 as 'alex'\ndebug1: Next authentication method: publickey\ndebug1: Offering public key: /home/alex/.ssh/id_ed25519_work ED25519 SHA256:xY9kL2...\ndebug2: we sent a publickey packet, wait for reply\ndebug1: Authentications that can continue: publickey\ndebug1: No more authentication methods to try.\nalex@203.0.113.10: Permission denied (publickey).",
      explanation:
        'Forces SSH to offer only your intended key (-o IdentitiesOnly=yes) and logs every offer and server response.',
      whatToLookFor:
        '"Offering public key" followed by "Server accepts key" = key matched; followed immediately by "Authentications that can continue" = server rejected the key (wrong user, missing .pub, or bad remote perms).',
    },
    {
      id: 'fix-local-key-perms',
      level: 1,
      parentId: 'ssh-vvv',
      branchCondition: 'Permissions Too Open',
      label: 'Lock Down Local Key Permissions',
      sublabel: 'chmod 700 ~/.ssh && chmod 600',
      risk: 'caution',
      command:
        'chmod 700 ~/.ssh && chmod 600 ~/.ssh/id_ed25519_work && ls -ld ~/.ssh ~/.ssh/id_ed25519_work',
      output:
        'drwx------ 2 alex alex 4096 Dec  6 20:10 /home/alex/.ssh\n-rw------- 1 alex alex  411 Dec  6 20:10 /home/alex/.ssh/id_ed25519_work',
      explanation:
        'OpenSSH silently skips or refuses private keys readable by group or others ("UNPROTECTED PRIVATE KEY FILE").',
      whatToLookFor:
        'Confirm drwx------ (700) on ~/.ssh and -rw------- (600) on the private key; on Windows, use icacls with /inheritance:r /grant:r "%USERNAME%":(R).',
    },
    {
      id: 'check-ssh-config',
      level: 1,
      parentId: 'ssh-vvv',
      branchCondition: 'Wrong User or Key Offered',
      label: 'Inspect Resolved SSH Config',
      sublabel: 'ssh -G <host>',
      risk: 'safe',
      command: "ssh -G 203.0.113.10 | grep -E '^(hostname|user|port|identityfile|identitiesonly) '",
      output:
        'user root\nhostname 203.0.113.10\nport 22\nidentitiesonly no\nidentityfile ~/.ssh/id_ed25519\nidentityfile ~/.ssh/id_rsa',
      explanation:
        'Prints the exact effective settings OpenSSH resolves from ~/.ssh/config without opening a network connection.',
      whatToLookFor:
        'Wrong default cloud user (e.g., root instead of ubuntu/ec2-user) or identitiesonly no causing ssh-agent to exhaust MaxAuthTries before reaching your key.',
    },
    {
      id: 'fix-remote-authkeys',
      level: 2,
      parentId: 'check-ssh-config',
      branchCondition: 'Key Offered, Server Rejected',
      label: 'Verify Remote authorized_keys & Perms',
      sublabel: 'chmod 700 ~/.ssh && chmod 600 authorized_keys',
      risk: 'caution',
      command:
        'chmod 700 ~/.ssh && chmod 600 ~/.ssh/authorized_keys && ssh-keygen -lf ~/.ssh/authorized_keys',
      output: '256 SHA256:xY9kL2mN8pQ4rT7vW1zA3bC5dE6fG8hI0jK2lM4nO6p alex@laptop (ED25519)',
      explanation:
        'On the server (via cloud console), verify the exact SHA256 fingerprint matches your local key and that ~, ~/.ssh, and authorized_keys are not group-writable.',
      whatToLookFor:
        'Exact SHA256 match with local `ssh-keygen -lf ~/.ssh/id_ed25519_work.pub` and owner matching the login user (not root:root).',
    },
  ],
};
