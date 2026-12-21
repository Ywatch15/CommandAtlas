// Data + 3D layout for the Unix command DAG.
// World axes: x = right, y = up, z = depth (ground plane is x/z).
import {
  Terminal,
  Archive,
  FilePenLine,
  Cog,
  Wrench,
  Calculator,
  CalendarDays,
  PackageOpen,
  HardDrive,
  GitCompare,
  FileArchive,
  Hammer,
  ScrollText,
  Package,
  Split,
  Timer,
  SquarePen,
  Workflow,
  Minimize2,
  Pencil,
  FileDiff,
} from 'lucide-react';

export const ROOT_ID = 'unix';

/** Category palette – `dark` = luminous neon, `light` = deeper, readable accents. */
export const CATEGORIES = [
  {
    id: 'archive',
    label: 'Archive & Compress',
    short: 'Archive',
    icon: Archive,
    dark: '#a78bfa',
    light: '#6d4ae0',
    blurb: 'Pack, unpack and shrink files.',
  },
  {
    id: 'edit',
    label: 'Edit & Compare',
    short: 'Edit',
    icon: FilePenLine,
    dark: '#52adff',
    light: '#1a74d8',
    blurb: 'Change, diff and patch text.',
  },
  {
    id: 'build',
    label: 'Build & Process',
    short: 'Build',
    icon: Cog,
    dark: '#ffac51',
    light: '#c4670a',
    blurb: 'Run, time and chain programs.',
  },
  {
    id: 'util',
    label: 'Streams & Utilities',
    short: 'Utilities',
    icon: Wrench,
    dark: '#f477ad',
    light: '#cc2c75',
    blurb: 'Small tools for data and time.',
  },
];

export const ROOT_COLOR = { dark: '#51efd2', light: '#0c9a80' };

export const COMMANDS = [
  // Archive & Compress
  {
    id: 'tar',
    cat: 'archive',
    icon: Package,
    summary: 'Bundle many files into one archive.',
    example: 'tar -czvf backup.tar.gz ~/project',
    flags: ['-c create', '-x extract', '-z gzip', '-f file'],
  },
  {
    id: 'gzip',
    cat: 'archive',
    icon: FileArchive,
    summary: 'Fast, general-purpose compression (.gz).',
    example: 'gzip -9 access.log',
    flags: ['-d decompress', '-k keep input', '-1..-9 level'],
  },
  {
    id: 'bzip2',
    cat: 'archive',
    icon: Archive,
    summary: 'Higher ratio than gzip, a bit slower (.bz2).',
    example: 'bzip2 -k data.csv',
    flags: ['-d decompress', '-k keep input', '-z compress'],
  },
  {
    id: 'xz',
    cat: 'archive',
    icon: Minimize2,
    summary: 'Very high compression ratio (.xz / LZMA2).',
    example: 'xz -T0 -9 image.iso',
    flags: ['-T0 all cores', '-d decompress', '-l list'],
  },
  {
    id: 'cpio',
    cat: 'archive',
    icon: PackageOpen,
    summary: 'Copy files into / out of archives via stdin.',
    example: 'find . | cpio -ov > out.cpio',
    flags: ['-o create', '-i extract', '-p pass-through'],
  },

  // Edit & Compare
  {
    id: 'vi',
    cat: 'edit',
    icon: SquarePen,
    summary: 'Modal full-screen text editor.',
    example: 'vi /etc/hosts',
    flags: [':wq save+quit', ':q! discard', 'i insert mode'],
  },
  {
    id: 'ed',
    cat: 'edit',
    icon: Pencil,
    summary: 'The original line-oriented text editor.',
    example: "printf '1d\\nw\\nq\\n' | ed notes.txt",
    flags: ['p print', 'd delete', 's/a/b/ substitute'],
  },
  {
    id: 'diff',
    cat: 'edit',
    icon: GitCompare,
    summary: 'Show differences between two files.',
    example: 'diff -u old.txt new.txt',
    flags: ['-u unified', '-r recursive', '-q brief'],
  },
  {
    id: 'patch',
    cat: 'edit',
    icon: FileDiff,
    summary: 'Apply a diff file to source files.',
    example: 'patch -p1 < fix.diff',
    flags: ['-p1 strip path', '-R reverse', '--dry-run'],
  },

  // Build & Process
  {
    id: 'make',
    cat: 'build',
    icon: Hammer,
    summary: 'Build targets from a Makefile.',
    example: 'make -j8 all',
    flags: ['-j jobs', '-C dir', '-n dry-run'],
  },
  {
    id: 'time',
    cat: 'build',
    icon: Timer,
    summary: 'Measure how long a command takes.',
    example: 'time make -j8',
    flags: ['-v verbose (GNU)', '-p POSIX format'],
  },
  {
    id: 'xargs',
    cat: 'build',
    icon: Workflow,
    summary: 'Build command lines from standard input.',
    example: "find . -name '*.log' | xargs rm",
    flags: ['-n args per call', '-P parallel', '-0 NUL sep'],
  },
  {
    id: 'script',
    cat: 'build',
    icon: ScrollText,
    summary: 'Record a terminal session to a file.',
    example: 'script -q session.log',
    flags: ['-a append', '-c cmd', '-q quiet'],
  },

  // Streams & Utilities
  {
    id: 'bc',
    cat: 'util',
    icon: Calculator,
    summary: 'Arbitrary-precision calculator language.',
    example: "echo 'scale=4; 22/7' | bc",
    flags: ['-l math lib', '-q quiet'],
  },
  {
    id: 'cal',
    cat: 'util',
    icon: CalendarDays,
    summary: 'Print a calendar in the terminal.',
    example: 'cal -3',
    flags: ['-3 three months', '-y whole year', '-m Monday first'],
  },
  {
    id: 'dd',
    cat: 'util',
    icon: HardDrive,
    summary: 'Low-level block copy and conversion.',
    example: 'dd if=/dev/zero of=disk.img bs=1M count=64',
    flags: ['if= input', 'of= output', 'bs= block size'],
  },
  {
    id: 'tee',
    cat: 'util',
    icon: Split,
    summary: 'Read stdin, write to stdout AND files.',
    example: 'make 2>&1 | tee build.log',
    flags: ['-a append', '-i ignore SIGINT'],
  },
];

export const ROOT_NODE_META = {
  id: ROOT_ID,
  label: 'Unix',
  icon: Terminal,
  summary: 'The central starting point. Every command below is grouped by what it is used for.',
};

const SIZES = {
  root: { w: 84, h: 22, d: 52 },
  cat: { w: 70, h: 19, d: 42 },
  cmd: { w: 58, h: 15, d: 34 },
};
const LEVEL_Y = { root: 0, cat: 46, cmd: 92 };
const CAT_RADIUS = 330;
const CMD_RADIUS = 640;

/** Build the graph (nodes + edges) with a radial 3D layout. */
export function buildGraph() {
  const nodes = [];
  const edges = [];

  nodes.push({
    id: ROOT_ID,
    kind: 'root',
    cat: null,
    label: 'unix',
    icon: Terminal,
    x: 0,
    y: LEVEL_Y.root,
    z: 0,
    ...SIZES.root,
  });

  CATEGORIES.forEach((cat, ci) => {
    // each category owns one quadrant of the ground plane
    const centre = Math.PI / 4 + (ci * Math.PI) / 2;
    const cx = Math.cos(centre) * CAT_RADIUS;
    const cz = Math.sin(centre) * CAT_RADIUS;
    nodes.push({
      id: `cat:${cat.id}`,
      kind: 'cat',
      cat: cat.id,
      label: cat.short.toLowerCase(),
      icon: cat.icon,
      x: cx,
      y: LEVEL_Y.cat,
      z: cz,
      ...SIZES.cat,
    });
    edges.push({
      id: `${ROOT_ID}->cat:${cat.id}`,
      from: ROOT_ID,
      to: `cat:${cat.id}`,
      cat: cat.id,
    });

    const kids = COMMANDS.filter((c) => c.cat === cat.id);
    const span = Math.min(Math.PI / 2 - 0.2, (kids.length - 1) * 0.33);
    kids.forEach((cmd, i) => {
      const t = kids.length === 1 ? 0 : i / (kids.length - 1) - 0.5;
      const ang = centre + t * span;
      nodes.push({
        id: cmd.id,
        kind: 'cmd',
        cat: cat.id,
        label: cmd.id,
        icon: cmd.icon,
        x: Math.cos(ang) * CMD_RADIUS,
        y: LEVEL_Y.cmd,
        z: Math.sin(ang) * CMD_RADIUS,
        ...SIZES.cmd,
      });
      edges.push({
        id: `cat:${cat.id}->${cmd.id}`,
        from: `cat:${cat.id}`,
        to: cmd.id,
        cat: cat.id,
      });
    });
  });

  return { nodes, edges };
}

export const commandById = Object.fromEntries(COMMANDS.map((c) => [c.id, c]));
export const categoryById = Object.fromEntries(CATEGORIES.map((c) => [c.id, c]));
