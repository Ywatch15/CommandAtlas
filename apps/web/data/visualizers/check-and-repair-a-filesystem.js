export const checkAndRepairAFilesystem = {
  engine: 'state-map',
  slug: 'check-and-repair-a-filesystem',
  title: 'Check and Repair a Filesystem',
  subtitle: 'Unmount cleanly, preview errors read-only first, repair safely, and remount.',
  category: 'file-systems',
  states: [
    { id: 'mounted-ro', label: 'Degraded / Mounted', sublabel: '/dev/sdb1 attached' },
    { id: 'unmounted', label: 'Unmounted', sublabel: 'Safe offline state' },
    { id: 'checked', label: 'Dry-Run Audited', sublabel: 'fsck -n report' },
    { id: 'repaired', label: 'Repaired & Mounted', sublabel: 'Read-write verified' },
  ],
  transitions: [
    {
      id: 'inspect-lsblk',
      fromState: 'mounted-ro',
      toState: 'mounted-ro',
      reversible: true,
      label: 'Verify Partition & Filesystem Type',
      sublabel: 'lsblk -f',
      risk: 'safe',
      command: 'lsblk -f && mount | grep /dev/sdb1',
      output:
        'NAME   FSTYPE FSVER LABEL     UUID                                 FSAVAIL FSUSE% MOUNTPOINTS\nsda2   ext4   1.0             4a1b2c3d-5e6f-7890-abcd-ef1234567890   26.1G    32% /\nsdb1   ext4   1.0   data-disk 9f4c2a1b-8e34-4b10-9a77-123456789abc   81.2G    18% /mnt/data\n/dev/sdb1 on /mnt/data type ext4 (ro,relatime,errors=remount-ro)',
      explanation:
        'Confirms the exact partition path, filesystem type (`ext2`/`ext3`/`ext4`), and whether the kernel already forced it into read-only (`ro`) protection mode.',
      whatToLookFor:
        'Verify `FSTYPE` is `ext2`/`ext3`/`ext4` (`xfs` requires `xfs_repair` instead of `fsck`) and that `MOUNTPOINTS` is not `/` (live root filesystems must be repaired from a live USB or recovery shell).',
    },
    {
      id: 'umount-clean',
      fromState: 'mounted-ro',
      toState: 'unmounted',
      reversible: true,
      label: 'Unmount Target Partition First',
      sublabel: 'sudo umount /dev/sdb1',
      risk: 'caution',
      command: 'cd ~ && sudo umount /dev/sdb1 && lsblk -f /dev/sdb1',
      output:
        'NAME FSTYPE FSVER LABEL     UUID                                 FSAVAIL FSUSE% MOUNTPOINTS\nsdb1 ext4   1.0   data-disk 9f4c2a1b-8e34-4b10-9a77-123456789abc',
      explanation:
        'Moves your shell out of `/mnt/data`, detaches `/dev/sdb1`, and confirms `MOUNTPOINTS` is blank so kernel caches cannot collide with `fsck`.',
      whatToLookFor:
        'If `umount` prints `target is busy`, find what holds open files on the mount with `sudo lsof +f -- /mnt/data` or `sudo fuser -vm /mnt/data` and stop those processes cleanly first.',
      warning:
        'Never run `fsck` in repair mode on a mounted read-write filesystem—the kernel can overwrite repairs mid-run and permanently corrupt data.',
    },
    {
      id: 'fsck-dryrun',
      fromState: 'unmounted',
      toState: 'checked',
      reversible: true,
      label: 'Preview Errors Without Writing',
      sublabel: 'sudo fsck -n /dev/sdb1',
      risk: 'safe',
      command: 'sudo fsck -n /dev/sdb1',
      output:
        'fsck from util-linux 2.39.3\ne2fsck 1.47.0\nPass 1: Checking inodes, blocks, and sizes\nInode 41822 has illegal block(s).  Clear? no\nPass 2: Checking directory structure\nPass 3: Checking directory connectivity\nPass 4: Checking reference counts\nPass 5: Checking group summary information\n/dev/sdb1: ********** WARNING: Filesystem still has errors **********',
      explanation:
        'Runs a non-destructive read-only audit (`-n`) across all five `e2fsck` passes so you see the exact scope of corruption before writing a single byte to disk.',
      whatToLookFor:
        'Only a few orphaned inodes or free-block count mismatches are routine to repair; thousands of I/O read errors mean the drive hardware itself is failing—clone it with `ddrescue` before repairing.',
    },
    {
      id: 'fsck-repair',
      fromState: 'checked',
      toState: 'repaired',
      reversible: false,
      label: 'Repair Filesystem & Remount',
      sublabel: 'sudo fsck /dev/sdb1 && mount',
      risk: 'destructive',
      command:
        'sudo fsck /dev/sdb1 && sudo mount /dev/sdb1 /mnt/data && ls -la /mnt/data /mnt/data/lost+found',
      output:
        'e2fsck 1.47.0\ndata-disk: ***** FILE SYSTEM WAS MODIFIED *****\ndata-disk: 1420/655360 files (0.4% non-contiguous), 184210/2621440 blocks\n/mnt/data/lost+found:\ntotal 16\ndrwx------ 2 root root 16384 Dec  6 22:55 .',
      explanation:
        'Repairs inconsistent metadata interactively (or pass `-y` only when thousands of prompts appear), remounts read-write, and checks `lost+found` for recovered unlinked files.',
      whatToLookFor:
        'Verify `mount | grep /dev/sdb1` now shows `(rw,relatime)` instead of `(ro,...)` and check `sudo dmesg -T | tail -n 20` for any recurring `EXT4-fs error` or `I/O error` lines.',
      warning:
        'Back up critical data or image the failing drive before repairing if hardware I/O errors appear in `dmesg`.',
    },
  ],
};
