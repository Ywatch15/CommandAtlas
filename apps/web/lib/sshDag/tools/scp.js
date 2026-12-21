// scp — secure copy over ssh.
const scp = {
  id: 'scp',
  label: 'scp',
  category: 'transfer',
  tagline: 'Secure file copy over SSH',
  description:
    'Copies files and directories between hosts using ssh for transport and authentication. Since OpenSSH 9.0 it uses the SFTP protocol under the hood by default. For resumable syncs, prefer rsync over ssh.',
  man: 'man 1 scp',
  files: ['~/.ssh/config', '~/.ssh/known_hosts'],
  flags: [
    { flag: '-r', desc: 'Copy directories recursively' },
    { flag: '-P <port>', desc: 'Remote port (capital P!)' },
    { flag: '-i <file>', desc: 'Identity file' },
    { flag: '-J <jump>', desc: 'Jump host' },
    { flag: '-C', desc: 'Enable compression' },
    { flag: '-O', desc: 'Force the legacy SCP protocol' },
  ],
  examples: [
    { title: 'Upload a file', cmd: 'scp ./build.tar.gz user@example.com:/var/www/' },
    { title: 'Download a directory', cmd: 'scp -r user@example.com:/var/log/app ./logs' },
    { title: 'Custom port', cmd: 'scp -P 2222 -i ~/.ssh/id_ed25519 notes.txt user@example.com:~/' },
  ],
  links: [{ to: 'ssh', label: 'transfers over' }],
};

export default scp;
