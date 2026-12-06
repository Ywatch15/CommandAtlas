export const cleanUpDockerDiskSpace = {
  engine: 'state-map',
  slug: 'clean-up-docker-disk-space',
  title: 'Clean Up Docker Disk Space Safely',
  subtitle:
    'Reclaim gigabytes in the right order—containers before images—without wiping database volumes.',
  category: 'docker',
  states: [
    { id: 'audit', label: 'Usage Audit', sublabel: 'docker system df' },
    { id: 'containers', label: 'Exited Containers', sublabel: 'Blocking image removal' },
    { id: 'images', label: 'Unused Images', sublabel: 'Dangling & stale tags' },
    { id: 'pruned', label: 'Reclaimed Space', sublabel: 'Volumes preserved' },
  ],
  transitions: [
    {
      id: 'docker-df',
      fromState: 'audit',
      toState: 'containers',
      reversible: true,
      label: 'Audit Reclaimable Space First',
      sublabel: 'docker system df',
      risk: 'safe',
      command: 'docker system df && docker ps -a --filter "status=exited"',
      output:
        'TYPE            TOTAL     ACTIVE    SIZE      RECLAIMABLE\nImages          18        3         9.42GB    7.21GB (76%)\nContainers      11        3         418MB     312MB (74%)\nLocal Volumes   6         2         2.80GB    1.10GB (39%)\nBuild Cache     64        0         4.15GB    4.15GB\nCONTAINER ID   IMAGE       STATUS                      NAMES\n8a7b6c5d4e3f   myapp:0.9   Exited (0) 3 days ago       myapp-old',
      explanation:
        'Reveals whether disk bloat sits in old Images, exited Containers, Local Volumes, or Build Cache before you delete a single byte.',
      whatToLookFor:
        'Notice `Build Cache` (4.15GB) and `Images` (7.21GB reclaimable) usually hold 80%+ of wasted space; leave `Local Volumes` alone unless you have verified each volume is disposable.',
    },
    {
      id: 'rm-exited',
      fromState: 'containers',
      toState: 'images',
      reversible: false,
      label: 'Remove Verified Stopped Containers',
      sublabel: 'docker container prune',
      risk: 'caution',
      command: 'docker container prune',
      output:
        'WARNING! This will remove all stopped containers.\nAre you sure you want to continue? [y/N] y\nDeleted Containers:\n8a7b6c5d4e3f...\nTotal reclaimed space: 312MB',
      explanation:
        'Clears exited containers *before* removing images, because Docker refuses to delete any image still referenced by a stopped container.',
      whatToLookFor:
        'Confirm no stopped container holds uncopied debug files inside its writable layer before typing `y` (use `docker cp <id>:/path .` first if needed).',
    },
    {
      id: 'rmi-tags',
      fromState: 'images',
      toState: 'images',
      reversible: false,
      label: 'Delete Specific Stale Image Tags',
      sublabel: 'docker rmi myapp:0.9',
      risk: 'caution',
      command:
        'docker images --format "table {{.Repository}}\\t{{.Tag}}\\t{{.ID}}\\t{{.Size}}" && docker rmi myapp:0.9',
      output:
        'REPOSITORY   TAG     IMAGE ID       SIZE\nmyapp        1.0     4f8a2b1c9d0e   248MB\nmyapp        0.9     9c8b7a6d5e4f   244MB\nUntagged: myapp:0.9\nDeleted: sha256:9c8b7a6d5e4f...',
      explanation:
        'Deletes obsolete version tags selectively while keeping active base images (`node:20-alpine`, `postgres:16`) cached locally so builds stay fast.',
      whatToLookFor:
        'If `docker rmi` prints `image is being used by stopped container`, return to the previous step and remove that container first.',
    },
    {
      id: 'system-prune-safe',
      fromState: 'images',
      toState: 'pruned',
      reversible: false,
      label: 'Sweep Dangling Layers & Build Cache',
      sublabel: 'docker system prune (NO --volumes)',
      risk: 'destructive',
      command: 'docker system prune && docker system df',
      output:
        'Total reclaimed space: 8.64GB\nTYPE            TOTAL     ACTIVE    SIZE      RECLAIMABLE\nImages          4         3         2.21GB    0B (0%)\nBuild Cache     0         0         0B        0B',
      explanation:
        'Removes dangling `<none>` images, unused networks, stopped containers, and unused build cache in one sweep while preserving all named volumes.',
      whatToLookFor:
        'Add `--filter "until=168h"` to prune only artifacts older than 7 days, or `docker builder prune` when you only want to clear Build Cache.',
      warning:
        'Never add `--volumes` unless you are 100% certain no stopped database container relies on an unreferenced volume—`--volumes` permanently destroys data with no undo.',
    },
  ],
};
