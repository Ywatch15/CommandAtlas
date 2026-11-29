export const EXPLORE_CORE_TOOLS = [
  {
    label: 'Categories',
    href: '/categories',
    description: 'Browse all 21 CLI & OS command domains.',
    iconName: 'categories',
    matchPrefixes: ['/categories', '/category/'],
  },
  {
    label: 'Explain Command',
    href: '/explain',
    description: 'Deconstruct flags, pipes, and risk warnings.',
    iconName: 'explain',
  },
  {
    label: 'Compare',
    href: '/compare',
    description: 'Side-by-side flags, syntax, and OS diff.',
    iconName: 'compare',
  },
  {
    label: 'Learning Paths',
    href: '/learning',
    description: 'Structured step-by-step terminal mastery tracks.',
    iconName: 'learning',
    matchPrefixes: ['/learning', '/learn/'],
  },
  {
    label: 'Practice Labs',
    href: '/practice/all',
    description: 'Hands-on CLI scenarios with progressive hints.',
    iconName: 'practice',
    matchPrefixes: ['/practice'],
  },
  {
    label: 'Interview Prep',
    href: '/interview-prep/all',
    description: 'Flashcards & topic mastery assessment drills.',
    iconName: 'interview',
    matchPrefixes: ['/interview-prep'],
  },
];

export const EXPLORE_TOP_TECH = [
  {
    slug: 'linux',
    label: 'Linux',
    href: '/category/linux',
    description: 'System, shell, files & admin essentials',
  },
  {
    slug: 'git',
    label: 'Git',
    href: '/category/git',
    description: 'Branching, history & collaboration workflows',
  },
  {
    slug: 'docker',
    label: 'Docker',
    href: '/category/docker',
    description: 'Containers, images, compose & runtime',
  },
  {
    slug: 'kubernetes',
    label: 'Kubernetes',
    href: '/category/kubernetes',
    description: 'Clusters, kubectl & declarative ops',
  },
];

export const WORKSPACE_LINKS = [
  {
    label: 'Bookmarks',
    href: '/bookmarks',
    description: 'Saved commands, collections, and custom order.',
    iconName: 'bookmarks',
  },
  {
    label: 'Personal Notes',
    href: '/notes',
    description: 'Plain-text command notes synced offline.',
    iconName: 'notes',
  },
  {
    label: 'Profile & Streaks',
    href: '/profile',
    description: 'Local activity heatmap and sync account status.',
    iconName: 'profile',
  },
  {
    label: 'Settings & Packs',
    href: '/settings',
    description: 'Offline content packs, storage, and preferences.',
    iconName: 'settings',
  },
];

export const MOBILE_WHEEL_ITEMS = [
  {
    label: 'Categories',
    shortLabel: 'Topics',
    href: '/categories',
    iconName: 'categories',
    matchPrefixes: ['/categories', '/category/'],
  },
  {
    label: 'Explain',
    shortLabel: 'Explain',
    href: '/explain',
    iconName: 'explain',
  },
  {
    label: 'Compare',
    shortLabel: 'Compare',
    href: '/compare',
    iconName: 'compare',
  },
  {
    label: 'Learn',
    shortLabel: 'Learn',
    href: '/learning',
    iconName: 'learning',
    matchPrefixes: ['/learning', '/learn/'],
  },
  {
    label: 'Practice',
    shortLabel: 'Practice',
    href: '/practice/all',
    iconName: 'practice',
    matchPrefixes: ['/practice'],
  },
  {
    label: 'Interview',
    shortLabel: 'Interview',
    href: '/interview-prep/all',
    iconName: 'interview',
    matchPrefixes: ['/interview-prep'],
  },
  {
    label: 'Bookmarks',
    shortLabel: 'Saved',
    href: '/bookmarks',
    iconName: 'bookmarks',
  },
];

export const MOBILE_DOCK_ITEMS = [
  { label: 'Notes', href: '/notes', iconName: 'notes' },
  { label: 'Profile', href: '/profile', iconName: 'profile' },
  { label: 'Settings', href: '/settings', iconName: 'settings' },
];
