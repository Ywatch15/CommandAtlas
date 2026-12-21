export const groups = [
  [
    'Files & directories',
    'Folder',
    '#a78bfa',
    [
      [
        'mkdir',
        'FolderPlus',
        'Create directories, including missing parent directories with -p.',
        'mkdir -p projects/demo',
      ],
      ['ls', 'List', 'List directory contents, including hidden files with -a.', 'ls -lah'],
      ['cp', 'Copy', 'Copy a file or directory to a new location.', 'cp -i notes.txt backup.txt'],
      ['mv', 'MoveRight', 'Move or rename a file or directory.', 'mv -i old.txt new.txt'],
      ['rm', 'Trash2', 'Remove files. Use -i to ask before deletion.', 'rm -i draft.txt'],
      ['rmdir', 'FolderMinus', 'Remove an empty directory.', 'rmdir empty-folder'],
      ['tree', 'Network', 'Display a directory hierarchy as a tree.', 'tree -L 2'],
    ],
  ],
  [
    'Disk & storage',
    'HardDrive',
    '#52adff',
    [
      ['lsblk', 'Blocks', 'List block devices and their filesystems.', 'lsblk -f'],
      ['blkid', 'Fingerprint', 'Show block device identifiers and filesystem types.', 'blkid'],
      [
        'fdisk',
        'Disc3',
        'Inspect or edit disk partition tables. The example only lists them.',
        'sudo fdisk -l',
      ],
      ['parted', 'ChartPie', 'Inspect or manage disk partitions.', 'sudo parted -l'],
      ['df', 'ChartNoAxesColumn', 'Report free and used filesystem space.', 'df -h'],
      [
        'du',
        'ChartColumnIncreasing',
        'Measure disk space used by files or directories.',
        'du -sh .',
      ],
      ['lsof', 'FileSearch', 'List open files and the processes using them.', 'lsof -u "$USER"'],
    ],
  ],
  [
    'Filesystems',
    'Database',
    '#ffac51',
    [
      [
        'mount',
        'ArrowUpFromLine',
        'Attach a filesystem, or list mounts with no arguments.',
        'mount',
      ],
      [
        'umount',
        'ArrowDownToLine',
        'Detach a mounted filesystem after closing any open files.',
        'sudo umount /mnt/example',
      ],
      [
        'mkfs',
        'DatabaseZap',
        'Create a filesystem. Formatting erases data; this example only shows help.',
        'mkfs --help',
      ],
      [
        'fsck',
        'ShieldCheck',
        'Check or repair a filesystem. -N previews the check without running it.',
        'fsck -N /dev/sdX1',
      ],
      [
        'tune2fs',
        'SlidersHorizontal',
        'Inspect or adjust ext filesystem parameters. Replace the sample device with an ext partition.',
        'sudo tune2fs -l /dev/sdX1',
      ],
      [
        'find',
        'Search',
        'Walk a filesystem tree and match files by name or attributes.',
        "find . -type f -name '*.txt'",
      ],
      ['locate', 'MapPin', 'Search an indexed database of filesystem paths.', 'locate notes.txt'],
    ],
  ],
  [
    'Scheduling',
    'Clock3',
    '#f477ad',
    [
      [
        'cron',
        'CalendarClock',
        'Run scheduled tasks via the cron daemon. Check service status on Debian with systemd.',
        'systemctl status cron',
      ],
      ['crontab', 'CalendarDays', 'View or edit a user’s recurring job schedule.', 'crontab -l'],
      [
        'anacron',
        'History',
        'Run periodic jobs missed while the system was off. Test the configuration with -T.',
        'anacron -T',
      ],
      [
        'batch',
        'Layers',
        'Queue a command to run when system load permits.',
        "echo 'date' | batch",
      ],
      [
        'atrm',
        'CalendarMinus',
        'Remove a queued job by its ID. Verify the ID with atq first.',
        'atrm 12',
      ],
      ['atq', 'ListOrdered', 'List pending one-time jobs and their IDs.', 'atq'],
      [
        'at',
        'Timer',
        'Schedule a command to run once at a specified time.',
        "echo 'date' | at now + 1 hour",
      ],
    ],
  ],
];
export const prompt =
  `Create a responsive interactive 3D directed acyclic graph for Linux commands in React JSX, plain JavaScript and CSS. Use only a full-screen 3D preview, no 2D view. Center a glowing mint isometric terminal block labeled Linux. Connect it with smooth directional curves to four colored category blocks in separate quadrants. Fan seven smaller beveled glass icon blocks out from each category. Use luminous edges, moving light particles, monospace labels and a subtle dotted canvas. These are classification links, not execution dependencies. Support rotating the 3D scene, panning, pinch and wheel zoom, fit, search, category isolation and persistent light and dark themes. Select a command for its description and copyable example. Include a code and prompt export dialog. Use these categories and commands:\n` +
  groups
    .map(([name, , color, items]) => `${name} (${color}): ${items.map((row) => row[0]).join(', ')}`)
    .join('\n');
