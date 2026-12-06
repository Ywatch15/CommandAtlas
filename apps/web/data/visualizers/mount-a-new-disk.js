export const mountANewDisk = {
  engine: 'state-map',
  slug: 'mount-a-new-disk',
  title: 'Add and Mount a New Disk Lifecycle',
  subtitle:
    'Progress safely from raw block device to partitioned ext4 filesystem and UUID-backed /etc/fstab.',
  category: 'file-systems',
  states: [
    { id: 'raw', label: 'Raw Disk', sublabel: '/dev/sdb (blank)' },
    { id: 'partitioned', label: 'GPT Partition', sublabel: '/dev/sdb1' },
    { id: 'formatted', label: 'ext4 Filesystem', sublabel: 'Superblock + UUID' },
    { id: 'mounted', label: 'Persistent Mount', sublabel: '/mnt/data + fstab' },
  ],
  transitions: [
    {
      id: 'verify-raw',
      fromState: 'raw',
      toState: 'raw',
      reversible: true,
      label: 'Verify Blank Target Device First',
      sublabel: 'lsblk -e 7',
      risk: 'safe',
      command: 'lsblk -e 7 -o NAME,SIZE,TYPE,FSTYPE,TRAN,MODEL,MOUNTPOINTS',
      output:
        'NAME   SIZE TYPE FSTYPE TRAN   MODEL           MOUNTPOINTS\nsda     50G disk        nvme   NVMe_OS_Disk\n├─sda1 512M part vfat                          /boot/efi\n└─sda2 49.5G part ext4                         /\nsdb    100G disk        sata   Data_Volume_100',
      explanation:
        'Lists all physical disks while hiding snap `loop` devices (`-e 7`) so you confirm the exact blank drive before touching any partitioning tool.',
      whatToLookFor:
        'Your target disk (`sdb`) must have zero child partitions, empty `FSTYPE`, empty `MOUNTPOINTS`, and the exact expected `SIZE` (100G) and `MODEL`.',
    },
    {
      id: 'fdisk-gpt',
      fromState: 'raw',
      toState: 'partitioned',
      reversible: false,
      label: 'Create GPT Table & Partition 1',
      sublabel: 'sudo fdisk /dev/sdb',
      risk: 'destructive',
      command: 'sudo fdisk /dev/sdb',
      output:
        "Command (m for help): g  -> Created a new GPT disklabel.\nCommand (m for help): n  -> Created a new partition 1 of type 'Linux filesystem' and of size 100 GiB.\nCommand (m for help): p  -> /dev/sdb1  2048  209715166  100G  Linux filesystem\nCommand (m for help): w  -> The partition table has been altered. Syncing disks.",
      explanation:
        'Initializes a modern GPT partition table (`g`), creates partition 1 (`n`), lets you review it (`p`), and writes it to disk (`w`; press `q` anytime to abort safely).',
      whatToLookFor:
        'Press `p` *before* `g` to double-check zero existing partitions exist, and verify `/dev/sdb1` appears in `lsblk /dev/sdb` afterward.',
      warning:
        'Writing a new partition table to the wrong device immediately wipes its partition map and makes existing data inaccessible.',
    },
    {
      id: 'mkfs-ext4',
      fromState: 'partitioned',
      toState: 'formatted',
      reversible: false,
      label: 'Format Partition With ext4',
      sublabel: 'sudo mkfs.ext4 /dev/sdb1',
      risk: 'destructive',
      command: 'sudo mkfs.ext4 -L data-disk /dev/sdb1',
      output:
        'mke2fs 1.47.0\nCreating filesystem with 26214144 4k blocks and 6553600 inodes\nFilesystem UUID: 9f4c2a1b-8e34-4b10-9a77-123456789abc\nWriting superblocks and filesystem accounting information: done',
      explanation:
        'Writes `ext4` superblocks, journal structures, label `data-disk`, and a unique persistent UUID onto `/dev/sdb1`.',
      whatToLookFor:
        'Confirm you targeted the *partition* (`/dev/sdb1`), not the raw whole disk (`/dev/sdb`), and verify `Writing superblocks... done` finishes cleanly.',
      warning:
        'mkfs.ext4 permanently erases any prior filesystem on the target partition. Double-check `/dev/sdb1` before pressing Enter.',
    },
    {
      id: 'mount-and-uuid',
      fromState: 'formatted',
      toState: 'mounted',
      reversible: true,
      label: 'Mount & Persist by UUID in /etc/fstab',
      sublabel: 'mount + blkid + mount -a',
      risk: 'caution',
      command:
        'sudo mkdir -p /mnt/data && sudo mount /dev/sdb1 /mnt/data && sudo blkid -s UUID -o value /dev/sdb1 && df -hT /mnt/data',
      output:
        '9f4c2a1b-8e34-4b10-9a77-123456789abc\nFilesystem     Type  Size  Used Avail Use% Mounted on\n/dev/sdb1      ext4   98G   24K   93G   1% /mnt/data\n# /etc/fstab entry: UUID=9f4c2a1b-8e34-4b10-9a77-123456789abc /mnt/data ext4 defaults,nofail 0 2',
      explanation:
        'Tests the mount manually, prints the exact UUID for `/etc/fstab` (immune to `/dev/sdb` letter shifts), and confirms available space with `df -hT`.',
      whatToLookFor:
        'After adding the `UUID=...` line with `nofail` to `/etc/fstab`, ALWAYS run `sudo mount -a` and `sudo findmnt --verify` before rebooting so a typo never drops you into emergency boot mode.',
    },
  ],
};
