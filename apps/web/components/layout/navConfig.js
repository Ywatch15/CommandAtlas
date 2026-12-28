export const BROWSE_LINK = {
  label: 'Browse',
  href: '/categories',
  matchPrefixes: ['/categories', '/category/', '/command/'],
};

export const LEARN_LINKS = [
  {
    label: 'Academy',
    href: '/academy',
    description: 'Guided tracks, ordered sheets, quizzes, and completion certificates.',
    matchPrefixes: ['/academy', '/certificate/'],
  },
  {
    label: 'System Design',
    href: '/system-design',
    description: '10 interactive architecture blueprints with live traffic & failure simulation.',
    matchPrefixes: ['/system-design'],
  },
  {
    label: 'Learning paths',
    href: '/learning',
    description: 'Guided multi-step CLI tracks with interactive sandboxes.',
    matchPrefixes: ['/learning', '/learn/'],
  },
  {
    label: 'Roadmaps',
    href: '/roadmaps',
    description: 'Career roadmaps for Backend, DevOps, and Linux Administrator.',
    matchPrefixes: ['/roadmaps'],
  },
  {
    label: 'Workflows',
    href: '/workflows',
    description: 'Real-world multi-command pipelines and incident runbooks.',
    matchPrefixes: ['/workflows', '/workflow/'],
  },
  {
    label: 'The Visuals',
    href: '/visualizers',
    description: 'Interactive 2D visualizer tools and 3D Git & Bash DAGs.',
    matchPrefixes: ['/visualizers', '/visuals'],
    children: [
      {
        label: 'Visualizer Tool',
        href: '/visualizers',
        description: 'Decision trees, pipelines, topologies, and bit calculators.',
      },
      {
        label: '3D Visuals',
        href: '/visuals',
        description: 'Interactive 3D Git & Bash command DAGs.',
      },
    ],
  },
  {
    label: 'Interview prep',
    href: '/interview-prep/all',
    description: 'Flashcard drills and topic mastery assessments.',
    matchPrefixes: ['/interview-prep'],
  },
  {
    label: 'Practice lab',
    href: '/practice/all',
    description: 'Hands-on terminal scenarios with progressive hints.',
    matchPrefixes: ['/practice'],
  },
  {
    label: 'Review deck',
    href: '/review',
    description: 'Spaced-repetition flashcards from Interview Q&A and Practice.',
    matchPrefixes: ['/review'],
  },
  {
    label: 'Mastery atlas',
    href: '/atlas',
    description: '21-topic constellation map, mastery breakdown, streak & badges.',
    matchPrefixes: ['/atlas'],
  },
];

export const TOOLS_LINKS = [
  {
    label: 'Compare',
    href: '/compare',
    description: 'Side-by-side flags, syntax, and OS differences.',
  },
  {
    label: 'Explain',
    href: '/explain',
    description: 'Deconstruct flags, pipes, and destructive options.',
  },
  {
    label: 'Incident War-Room',
    href: '/war-room',
    description: 'Diagnose & fix 6 live-fire SRE terminal incidents offline.',
    matchPrefixes: ['/war-room'],
  },
  {
    label: 'Search',
    href: '/search',
    action: 'open-search',
    description: 'Instant offline command & task finder (⌘K).',
  },
  {
    label: 'Error decoder',
    href: '/errors',
    description: 'Paste terminal errors to decode root causes & fixes offline.',
    matchPrefixes: ['/errors'],
  },
  {
    label: 'Command builder',
    href: '/build',
    description: 'Assemble multi-flag CLI commands interactively offline.',
    matchPrefixes: ['/build'],
  },
  {
    label: 'Bookmarks',
    href: '/bookmarks',
    description: 'Saved commands, collections, and custom order.',
  },
  {
    label: 'Notes',
    href: '/notes',
    description: 'Private Markdown command notes synced offline.',
  },
];

export const ACCOUNT_PREFIXES = ['/profile', '/settings', '/login', '/signup'];

export const MOBILE_DRAWER_LINKS = [
  { label: 'Categories', href: '/categories' },
  { label: 'Academy', href: '/academy' },
  { label: 'Compare', href: '/compare' },
  { label: 'Explain', href: '/explain' },
  { label: 'Interview', href: '/interview-prep' },
  { label: 'Practice', href: '/practice' },
  { label: 'Review', href: '/review' },
  { label: 'Atlas', href: '/atlas' },
  { label: 'Learning', href: '/learning' },
  { label: 'Roadmaps', href: '/roadmaps' },
  { label: 'Workflows', href: '/workflows' },
  { label: 'The Visuals', href: '/visualizers' },
  { label: 'Errors', href: '/errors' },
  { label: 'Builder', href: '/build' },
  { label: 'Bookmarks', href: '/bookmarks' },
  { label: 'Notes', href: '/notes' },
  { label: 'Profile', href: '/profile' },
  { label: 'Settings', href: '/settings' },
];

export const MOBILE_DRAWER_GROUPS = [
  {
    id: 'browse',
    label: 'Browse',
    items: [{ label: 'Categories', href: '/categories' }],
  },
  {
    id: 'learn',
    label: 'Learn',
    items: [
      { label: 'Academy', href: '/academy', matchPrefixes: ['/academy', '/certificate/'] },
      { label: 'System Design', href: '/system-design', matchPrefixes: ['/system-design'] },
      { label: 'Learning paths', href: '/learning' },
      { label: 'Roadmaps', href: '/roadmaps', matchPrefixes: ['/roadmaps'] },
      { label: 'Workflows', href: '/workflows' },
      {
        label: 'The Visuals',
        href: '/visualizers',
        matchPrefixes: ['/visualizers', '/visuals'],
        children: [
          { label: 'Visualizer Tool', href: '/visualizers' },
          { label: '3D Visuals', href: '/visuals' },
        ],
      },
      { label: 'Interview prep', href: '/interview-prep' },
      { label: 'Practice lab', href: '/practice' },
      { label: 'Review deck', href: '/review' },
      { label: 'Mastery atlas', href: '/atlas' },
    ],
  },
  {
    id: 'tools',
    label: 'Tools',
    items: [
      { label: 'Compare', href: '/compare' },
      { label: 'Explain', href: '/explain' },
      { label: 'War-Room', href: '/war-room' },
      { label: 'Error decoder', href: '/errors' },
      { label: 'Command builder', href: '/build' },
      { label: 'Bookmarks', href: '/bookmarks' },
      { label: 'Notes', href: '/notes' },
    ],
  },
  {
    id: 'account',
    label: 'Account',
    items: [
      { label: 'Profile', href: '/profile' },
      { label: 'Settings', href: '/settings' },
    ],
  },
];

// Only expose How-to top-level link when a dedicated /how index route exists.
export const HOW_TO_ROUTE_EXISTS = false;

export function isRouteActive(pathname, item) {
  if (!pathname || !item) return false;
  if (Array.isArray(item.matchPrefixes)) {
    return item.matchPrefixes.some((prefix) => pathname === prefix || pathname.startsWith(prefix));
  }
  if (!item.href) return false;
  return pathname === item.href || pathname.startsWith(`${item.href}/`);
}

export function isAnyRouteActive(pathname, items) {
  return items.some((item) => isRouteActive(pathname, item));
}
