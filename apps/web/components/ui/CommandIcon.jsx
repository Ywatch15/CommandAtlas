'use client';
import { FaAws } from 'react-icons/fa6';
import {
  SiAnsible,
  SiCurl,
  SiDebian,
  SiDocker,
  SiGit,
  SiGooglecloud,
  SiHelm,
  SiHomebrew,
  SiJson,
  SiKubernetes,
  SiLinux,
  SiMysql,
  SiNeovim,
  SiNginx,
  SiNodedotjs,
  SiNpm,
  SiOpenssl,
  SiPacker,
  SiPostgresql,
  SiPython,
  SiRedhat,
  SiRedis,
  SiTerraform,
  SiTmux,
  SiUbuntu,
  SiVagrant,
  SiVim,
  SiYaml,
} from 'react-icons/si';
import { VscAzure } from 'react-icons/vsc';
import CategoryIcon from './CategoryIcon.jsx';
import { resolveCommandIconKey } from './iconResolver.js';

const COMMAND_BRAND_COMPONENTS = {
  'brand:terraform': SiTerraform,
  'brand:ansible': SiAnsible,
  'brand:helm': SiHelm,
  'brand:packer': SiPacker,
  'brand:vagrant': SiVagrant,
  'brand:aws': FaAws,
  'brand:azure': VscAzure,
  'brand:gcp': SiGooglecloud,
  'brand:docker': SiDocker,
  'brand:kubernetes': SiKubernetes,
  'brand:git': SiGit,
  'brand:nginx': SiNginx,
  'brand:postgresql': SiPostgresql,
  'brand:mysql': SiMysql,
  'brand:redis': SiRedis,
  'brand:npm': SiNpm,
  'brand:nodejs': SiNodedotjs,
  'brand:python': SiPython,
  'brand:curl': SiCurl,
  'brand:debian': SiDebian,
  'brand:ubuntu': SiUbuntu,
  'brand:homebrew': SiHomebrew,
  'brand:redhat': SiRedhat,
  'brand:vim': SiVim,
  'brand:neovim': SiNeovim,
  'brand:tmux': SiTmux,
  'brand:linux': SiLinux,
  'brand:openssl': SiOpenssl,
  'brand:json': SiJson,
  'brand:yaml': SiYaml,
};

/**
 * Monochrome prefix-aware command icon wrapper.
 * Falls back cleanly to CategoryIcon when a command has no dedicated tool brand logo.
 */
export default function CommandIcon({
  slug,
  category,
  size = 16,
  active = false,
  inheritColor = false,
  className = '',
  ...props
}) {
  const { key, matchedBy } = resolveCommandIconKey(slug, category);
  const BrandIcon = matchedBy === 'command' ? COMMAND_BRAND_COMPONENTS[key] : null;

  if (!BrandIcon) {
    return (
      <CategoryIcon
        slug={category}
        size={size}
        active={active}
        inheritColor={inheritColor}
        className={className}
        {...props}
      />
    );
  }

  const colorCls = inheritColor
    ? ''
    : active
      ? 'text-accent-primary'
      : 'text-text-muted group-hover:text-accent-primary';

  return (
    <BrandIcon
      size={size}
      aria-hidden="true"
      className={`shrink-0 transition-colors duration-fast ${colorCls} ${className}`.trim()}
      {...props}
    />
  );
}
