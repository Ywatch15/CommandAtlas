'use client';
import {
  Bookmark,
  Compass,
  FileText,
  FlaskConical,
  GitCompare,
  GraduationCap,
  LayoutGrid,
  Menu,
  MessageSquareCode,
  PanelLeft,
  Search,
  Settings,
  Smartphone,
  Terminal,
  User,
  X,
} from 'lucide-react';

const NAV_ICONS = {
  categories: LayoutGrid,
  explain: Terminal,
  compare: GitCompare,
  learning: GraduationCap,
  practice: FlaskConical,
  interview: MessageSquareCode,
  bookmarks: Bookmark,
  notes: FileText,
  profile: User,
  settings: Settings,
  search: Search,
  compass: Compass,
  menu: Menu,
  sidebar: PanelLeft,
  close: X,
  install: Smartphone,
};

export default function NavIcon({ name, size = 16, className = '', ...props }) {
  const Icon = NAV_ICONS[name] || Terminal;
  return (
    <Icon size={size} aria-hidden="true" className={`shrink-0 ${className}`.trim()} {...props} />
  );
}
