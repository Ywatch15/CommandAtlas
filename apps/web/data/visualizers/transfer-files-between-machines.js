export const transferFilesBetweenMachines = {
  engine: 'topology',
  slug: 'transfer-files-between-machines',
  title: 'Transfer Files Between Machines Over SSH',
  subtitle:
    'Choose between quick scp copies, resumable sftp sessions, and zero-temp-file tar streams.',
  category: 'ssh',
  zones: [
    { id: 'src', title: 'Local Machine' },
    { id: 'pipe', title: 'Encrypted SSH Channel (:22)' },
    { id: 'dst', title: 'Remote Machine' },
  ],
  nodes: [
    {
      id: 'local-files',
      zoneId: 'src',
      label: 'Source Files / ./build',
      port: 'Local Disk',
      risk: 'safe',
      command: 'du -sh ./build && find ./build -type f | wc -l',
      output: '48M\t./build\n1840',
      explanation:
        'Checks total size and file count first: a single file fits `scp`, an unstable multi-GB file fits `sftp reput`, and thousands of small files transfer far faster streamed via `tar | ssh`.',
      whatToLookFor:
        'High file count (hundreds/thousands of small files) makes `scp -r` slow due to per-file round trips—switch to the `tar | ssh` stream flow below.',
    },
    {
      id: 'ssh-channel',
      zoneId: 'pipe',
      label: 'SSH / SFTP Transport',
      port: 'TCP 22 (or custom -P)',
      risk: 'safe',
      command: 'sftp -P 2222 alex@203.0.113.10',
      output:
        'Connected to 203.0.113.10.\nsftp> lls -lh large-backup.iso\nsftp> reput large-backup.iso /backups/\nResuming upload of large-backup.iso to /backups/large-backup.iso\nlarge-backup.iso                        100% 1840MB  24.2MB/s   00:29',
      explanation:
        'Opens a stateful interactive SFTP session where `ls`/`cd` inspect remote folders, `lls`/`lcd` inspect local folders, and `reget`/`reput` resume dropped transfers.',
      whatToLookFor:
        'Both `scp` and `sftp` use uppercase `-P` for custom ports (unlike `ssh -p`); use `reget`/`reput` instead of `get`/`put` to resume interrupted large files.',
    },
    {
      id: 'remote-dest',
      zoneId: 'dst',
      label: 'Destination Directory',
      port: '/srv/deploy/release',
      risk: 'safe',
      command: "ssh alex@203.0.113.10 'mkdir -p /srv/deploy/release && df -h /srv/deploy/release'",
      output:
        'Filesystem      Size  Used Avail Use% Mounted on\n/dev/vda1        50G   14G   36G  28% /',
      explanation:
        'Creates the target directory and checks remote free disk space before starting a large transfer.',
      whatToLookFor:
        'Confirm `Avail` (36G) comfortably exceeds your local `du -sh` size so the transfer does not fail halfway and fill the remote disk.',
    },
  ],
  flows: [
    {
      id: 'flow-scp',
      from: './config',
      to: 'Remote /tmp/config',
      protocol: 'scp -rp (Quick Copy)',
      label: 'Direct Copy With scp',
      risk: 'caution',
      command: 'scp -rp ./config alex@203.0.113.10:/tmp/config',
      output:
        'app.yaml                                100% 4120     1.2MB/s   00:00\nroutes.json                             100% 8940     2.4MB/s   00:00',
      explanation:
        'Fastest single command for individual files or small directories, preserving modification timestamps (`-p`) and recursing (`-r`).',
      whatToLookFor:
        'Never forget the colon (`:`) after the hostname—omitting it silently copies your file to a local file named `alex@203.0.113.10` instead of uploading.',
      warning:
        'scp silently overwrites existing destination files with the same name without prompting.',
    },
    {
      id: 'flow-tar-stream',
      from: 'tar -czf - ./build',
      to: 'ssh tar -xzf -',
      protocol: 'Compressed Stream (No Temp File)',
      label: 'Stream Thousands of Small Files via tar | ssh',
      risk: 'safe',
      command:
        "tar -czf - -C ./build . | ssh alex@203.0.113.10 'tar -xzf - -C /srv/deploy/release && ls -la /srv/deploy/release | head -n 6'",
      output:
        'total 32\ndrwxr-xr-x 5 alex alex 4096 Dec  6 22:50 .\n-rw-r--r-- 1 alex alex 2410 Dec  6 22:48 index.html\ndrwxr-xr-x 2 alex alex 4096 Dec  6 22:48 assets',
      explanation:
        'Compresses `./build` straight to stdout (`-f -`), pipes the stream through encrypted SSH, and extracts directly on the remote host with zero temporary archive files written on either disk.',
      whatToLookFor:
        'Verify exit status `0` and check that `index.html` and `assets/` landed directly inside `/srv/deploy/release` rather than nested inside an extra `build/` subfolder.',
    },
  ],
};
