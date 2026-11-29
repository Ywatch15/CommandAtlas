'use client';
import {
  Activity,
  Binary,
  Clock,
  Cloud,
  Cpu,
  FileCode2,
  FileText,
  FolderTree,
  KeyRound,
  Network,
  Package,
  Regex,
  ShieldCheck,
  Terminal,
  Wrench,
} from 'lucide-react';
import { SiDocker, SiGit, SiGnubash, SiKubernetes, SiLinux } from 'react-icons/si';
import { VscTerminalPowershell } from 'react-icons/vsc';
import { resolveCategoryIconKey } from './iconResolver.js';

const CATEGORY_COMPONENTS = {
  'brand:bash': SiGnubash,
  'brand:docker': SiDocker,
  'brand:git': SiGit,
  'brand:kubernetes': SiKubernetes,
  'brand:linux': SiLinux,
  'brand:powershell': VscTerminalPowershell,
  'lucide:Cloud': Cloud,
  'lucide:Clock': Clock,
  'lucide:Wrench': Wrench,
  'lucide:FolderTree': FolderTree,
  'lucide:Cpu': Cpu,
  'lucide:Network': Network,
  'lucide:Package': Package,
  'lucide:ShieldCheck': ShieldCheck,
  'lucide:Activity': Activity,
  'lucide:Regex': Regex,
  'lucide:FileCode2': FileCode2,
  'lucide:KeyRound': KeyRound,
  'lucide:Binary': Binary,
  'lucide:FileText': FileText,
  'lucide:Terminal': Terminal,
};

/**
 * Monochrome category icon wrapper.
 * Resolves brand logos for flagship tools/OSes and Lucide technical icons for domain categories.
 */
export default function CategoryIcon({
  slug,
  size = 16,
  active = false,
  inheritColor = false,
  className = '',
  ...props
}) {
  const key = resolveCategoryIconKey(slug);
  const Icon = CATEGORY_COMPONENTS[key] || Terminal;
  const colorCls = inheritColor
    ? ''
    : active
      ? 'text-accent-primary'
      : 'text-text-muted group-hover:text-accent-primary';

  return (
    <Icon
      size={size}
      aria-hidden="true"
      className={`shrink-0 transition-colors duration-fast ${colorCls} ${className}`.trim()}
      {...props}
    />
  );
}
