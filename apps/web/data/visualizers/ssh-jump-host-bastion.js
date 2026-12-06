export const sshJumpHostBastion = {
  engine: 'topology',
  slug: 'ssh-jump-host-bastion',
  title: 'Connect Through a Jump Host (ProxyJump)',
  subtitle: 'Tunnel end-to-end through a bastion without ever copying private keys onto it.',
  category: 'ssh',
  zones: [
    { id: 'client', title: 'Local Workstation (Keys Stay Here)' },
    { id: 'dmz', title: 'Public DMZ (Bastion)' },
    { id: 'private', title: 'Private VPC Subnet (No Public IP)' },
  ],
  nodes: [
    {
      id: 'local-keys',
      zoneId: 'client',
      label: 'Local ssh + Private Keys',
      port: '~/.ssh/id_ed25519_*',
      risk: 'safe',
      command:
        'ssh -G internal-app | grep -E "^(hostname|user|proxyjump|identityfile|identitiesonly) "',
      output:
        'user alex\nhostname 10.0.1.25\nproxyjump bastion\nidentitiesonly yes\nidentityfile ~/.ssh/id_ed25519_internal',
      explanation:
        'Both private keys stay strictly on your local laptop—never uploaded to the bastion and never exposed via risky agent forwarding (`-A`).',
      whatToLookFor:
        'Confirm `proxyjump bastion` and `identitiesonly yes` appear in `ssh -G` so OpenSSH uses the right key for each hop automatically.',
    },
    {
      id: 'bastion-box',
      zoneId: 'dmz',
      label: 'Bastion Jump Host',
      port: '203.0.113.10:22',
      risk: 'safe',
      command: 'ssh -v -J alex@bastion.example.com alex@10.0.1.25',
      output:
        'debug1: Setting implicit ProxyCommand from ProxyJump: ssh -W "[%h]:%p" alex@bastion.example.com\ndebug1: channel 0: open confirm -> forwarding encrypted bytes to 10.0.1.25:22',
      explanation:
        'ProxyJump asks the bastion solely to forward raw encrypted TCP bytes (`-W`). Even `root` on the bastion cannot read your inner session or steal your private key.',
      whatToLookFor:
        'If hop 1 connects but hop 2 prints `channel 0: open failed: administratively prohibited`, check `AllowTcpForwarding yes` on the bastion `sshd_config`.',
    },
    {
      id: 'internal-host',
      zoneId: 'private',
      label: 'Private App Server',
      port: '10.0.1.25:22',
      risk: 'safe',
      command: 'scp -J alex@bastion.example.com ./release.tar.gz alex@10.0.1.25:/tmp/',
      output: 'release.tar.gz                          100%  4.2MB   8.4MB/s   00:00',
      explanation:
        'Accepts SSH only from the bastion private IP/security group; `scp`, `sftp`, and Git-over-SSH honor `-J` and `~/.ssh/config` `ProxyJump` automatically.',
      whatToLookFor:
        'Confirm `10.0.1.25` has no public IP and its firewall allows TCP 22 strictly from the bastion subnet.',
    },
  ],
  flows: [
    {
      id: 'outer-hop',
      from: 'Workstation',
      to: 'Bastion (203.0.113.10:22)',
      protocol: 'Outer SSH Hop 1',
      label: 'Step 1: Authenticate to Bastion',
      risk: 'safe',
      command: 'ssh -J alex@bastion.example.com alex@10.0.1.25',
      output: 'Authenticated to bastion.example.com -> opening raw TCP tunnel to 10.0.1.25:22',
      explanation:
        'Establishes the outer encrypted SSH connection to the public bastion and requests a stdio forward to `10.0.1.25:22`.',
      whatToLookFor:
        'You can chain multiple hops with commas and no spaces (`-J jump1,jump2`) or specify custom ports (`-J alex@bastion.example.com:2222`).',
    },
    {
      id: 'inner-e2e',
      from: 'Workstation',
      to: 'Private Server (10.0.1.25:22)',
      protocol: 'End-to-End Encrypted Inner SSH',
      label: 'Step 2: Direct End-to-End Auth to Private Host',
      risk: 'safe',
      command: 'ssh internal-app "hostname && hostname -I"',
      output: 'internal-app-01\n10.0.1.25',
      explanation:
        'Your local workstation performs the full inner key handshake and encryption directly with `10.0.1.25` inside the bastion tunnel.',
      whatToLookFor:
        'The remote prompt/output shows the private host (`10.0.1.25`) directly in one command without ever leaving a shell open on the bastion.',
    },
  ],
};
