// sftp — interactive secure file transfer.
const sftp = {
  id: 'sftp',
  label: 'sftp',
  category: 'transfer',
  tagline: 'Interactive secure file transfer',
  description:
    'An FTP-like interactive client that runs the SFTP subsystem of sshd through an ssh connection. It supports directory listing, resuming downloads, permission changes and scripted batch mode.',
  man: 'man 1 sftp',
  files: ['~/.ssh/config', '/etc/ssh/sshd_config (Subsystem sftp)'],
  flags: [
    { flag: '-P <port>', desc: 'Remote port' },
    { flag: '-i <file>', desc: 'Identity file' },
    { flag: '-b <batchfile>', desc: 'Run commands from a file (non-interactive)' },
    { flag: '-r', desc: 'Recursive get/put' },
    { flag: '-J <jump>', desc: 'Jump host' },
  ],
  examples: [
    { title: 'Open a session', cmd: 'sftp user@example.com' },
    {
      title: 'Inside the prompt',
      cmd: 'sftp> put report.pdf\nsftp> get -r /var/backups ./backups\nsftp> ls -l',
    },
    { title: 'Batch mode', cmd: 'sftp -b commands.txt user@example.com' },
  ],
  links: [{ to: 'ssh', label: 'subsystem over' }],
};

export default sftp;
