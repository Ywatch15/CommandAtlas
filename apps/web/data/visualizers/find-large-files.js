export const findLargeFiles = {
  engine: 'pipeline-strip',
  slug: 'find-large-files',
  title: 'Find the Largest Files and Folders',
  subtitle: 'Rank directory disk usage on one filesystem, then surface oversized individual files.',
  category: 'file-systems',
  stages: [
    {
      id: 'du-measure',
      stageNumber: 1,
      label: 'du -xh -d 1',
      sublabel: 'Measure folders',
      risk: 'safe',
      command: 'sudo du -xh -d 1 /var 2>/dev/null',
      inputSample: '/var (42 folders across local disk + mounted volumes)',
      outputSample:
        '12M\t/var/backups\n14G\t/var/lib\n3.8G\t/var/log\n420M\t/var/cache\n8.0K\t/var/mail\n18G\t/var',
      output:
        '12M\t/var/backups\n14G\t/var/lib\n3.8G\t/var/log\n420M\t/var/cache\n8.0K\t/var/mail\n18G\t/var',
      explanation:
        'Walks `/var` one level deep (`-d 1`, portable across Linux and macOS), sums allocated disk blocks (`-h`), and stays strictly on the same filesystem (`-x`).',
      whatToLookFor:
        'Compare the bottom total (`18G /var`) against `df -h /var`—if `df` reports much higher usage than `du`, a running daemon is holding open a deleted log file (`sudo lsof +L1`).',
    },
    {
      id: 'sort-hr',
      stageNumber: 2,
      label: 'sort -hr',
      sublabel: 'Human size sort',
      risk: 'safe',
      command: 'sudo du -xh -d 1 /var 2>/dev/null | sort -hr',
      inputSample: '12M\t/var/backups\n14G\t/var/lib\n3.8G\t/var/log\n420M\t/var/cache\n18G\t/var',
      outputSample: '18G\t/var\n14G\t/var/lib\n3.8G\t/var/log\n420M\t/var/cache\n12M\t/var/backups',
      output: '18G\t/var\n14G\t/var/lib\n3.8G\t/var/log\n420M\t/var/cache\n12M\t/var/backups',
      explanation:
        'Pipes `du` into `sort -hr` so `T`, `G`, `M`, and `K` suffixes sort accurately in descending order.',
      whatToLookFor:
        'Plain numeric `sort -nr` ignores unit letters and falsely ranks `420M` above `14G`—confirm `G` entries always appear above `M` entries.',
    },
    {
      id: 'head-limit',
      stageNumber: 3,
      label: 'head -n 15',
      sublabel: 'Top 15 consumers',
      risk: 'safe',
      command: 'sudo du -xh -d 1 /var 2>/dev/null | sort -hr | head -n 15',
      inputSample: '42 ranked subdirectory rows',
      outputSample: '18G\t/var\n14G\t/var/lib\n3.8G\t/var/log\n420M\t/var/cache\n12M\t/var/backups',
      output: '18G\t/var\n14G\t/var/lib\n3.8G\t/var/log\n420M\t/var/cache\n12M\t/var/backups',
      explanation:
        'Trims output to the 15 largest directories so you can immediately re-run the pipeline on the #1 folder (for example, `/var/lib`).',
      whatToLookFor:
        'Drill down one level at a time (`/var` -> `/var/lib` -> `/var/lib/docker`) to locate the exact growing subsystem quickly.',
    },
    {
      id: 'find-oversized',
      stageNumber: 4,
      label: 'find -size +500M',
      sublabel: 'Pinpoint huge files',
      risk: 'safe',
      command:
        'sudo find /var -xdev -type f -size +500M -exec ls -lh {} + 2>/dev/null | sort -k5 -hr | head -n 10',
      inputSample: '/var/lib & /var/log (thousands of nested files)',
      outputSample:
        '-rw-r----- 1 postgres postgres 9.2G Dec  1 02:30 /var/lib/postgresql/dump-2026-12-01.sql\n-rw-r--r-- 1 root     root     2.4G Dec  6 22:10 /var/log/app/debug.log\n-rw-r----- 1 root     adm      810M Nov 29 00:00 /var/log/journal/system.journal',
      output:
        '-rw-r----- 1 postgres postgres 9.2G Dec  1 02:30 /var/lib/postgresql/dump-2026-12-01.sql\n-rw-r--r-- 1 root     root     2.4G Dec  6 22:10 /var/log/app/debug.log\n-rw-r----- 1 root     adm      810M Nov 29 00:00 /var/log/journal/system.journal',
      explanation:
        'Searches the same filesystem (`-xdev`) for regular files larger than 500 MiB (`+500M` on Linux; `+500m` on macOS) and ranks the 10 biggest files.',
      whatToLookFor:
        'Check timestamps and owners: an old `.sql` dump can be archived or removed, while an active `debug.log` should be truncated or rotated cleanly rather than unlinked blindly.',
    },
  ],
};
