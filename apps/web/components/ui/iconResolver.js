/**
 * Pure deterministic category & command icon key resolution.
 * Kept framework-free so Node tests and UI wrappers share one source of truth.
 */

export const CATEGORY_ICON_KEYS = Object.freeze({
  bash: 'brand:bash',
  docker: 'brand:docker',
  git: 'brand:git',
  kubernetes: 'brand:kubernetes',
  linux: 'brand:linux',
  powershell: 'brand:powershell',
  'cloud-cli': 'lucide:Cloud',
  cron: 'lucide:Clock',
  'devops-utilities': 'lucide:Wrench',
  'file-systems': 'lucide:FolderTree',
  kernel: 'lucide:Cpu',
  networking: 'lucide:Network',
  'package-managers': 'lucide:Package',
  permissions: 'lucide:ShieldCheck',
  processes: 'lucide:Activity',
  regex: 'lucide:Regex',
  'shell-scripting': 'lucide:FileCode2',
  ssh: 'lucide:KeyRound',
  'system-calls': 'lucide:Binary',
  'text-processing': 'lucide:FileText',
  unix: 'lucide:Terminal',
});

export const COMMAND_PREFIX_RULES = Object.freeze([
  { pattern: /^terraform(?:$|-|\d)/, key: 'brand:terraform' },
  { pattern: /^ansible(?:$|-|\d)/, key: 'brand:ansible' },
  { pattern: /^helm(?:$|-|\d)/, key: 'brand:helm' },
  { pattern: /^packer(?:$|-|\d)/, key: 'brand:packer' },
  { pattern: /^vagrant(?:$|-|\d)/, key: 'brand:vagrant' },
  { pattern: /^aws(?:$|-|\d)/, key: 'brand:aws' },
  { pattern: /^az(?:$|-|\d)/, key: 'brand:azure' },
  { pattern: /^(?:gcloud|gsutil)(?:$|-|\d)/, key: 'brand:gcp' },
  { pattern: /^docker(?:$|-|\d)/, key: 'brand:docker' },
  { pattern: /^(?:kubectl|k9s)(?:$|-|\d)/, key: 'brand:kubernetes' },
  { pattern: /^git(?:$|-|\d)/, key: 'brand:git' },
  { pattern: /^nginx(?:$|-|\d)/, key: 'brand:nginx' },
  { pattern: /^(?:psql|postgres(?:ql)?)(?:$|-|\d)/, key: 'brand:postgresql' },
  { pattern: /^mysql(?:$|-|\d)/, key: 'brand:mysql' },
  { pattern: /^redis(?:$|-|\d)/, key: 'brand:redis' },
  { pattern: /^(?:npm|npx)(?:$|-|\d)/, key: 'brand:npm' },
  { pattern: /^node(?:js)?(?:$|-|\d)/, key: 'brand:nodejs' },
  { pattern: /^(?:python|pip)(?:$|-|\d)/, key: 'brand:python' },
  { pattern: /^curl(?:$|-|\d)/, key: 'brand:curl' },
  { pattern: /^ubuntu(?:$|-|\d)/, key: 'brand:ubuntu' },
  { pattern: /^(?:apt|dpkg)(?:$|-|\d)/, key: 'brand:debian' },
  { pattern: /^brew(?:$|-|\d)/, key: 'brand:homebrew' },
  { pattern: /^(?:yum|dnf|rpm)(?:$|-|\d)/, key: 'brand:redhat' },
  { pattern: /^nvim(?:$|-|\d)/, key: 'brand:neovim' },
  { pattern: /^vim(?:$|-|\d)/, key: 'brand:vim' },
  { pattern: /^tmux(?:$|-|\d)/, key: 'brand:tmux' },
  { pattern: /^(?:systemctl|journalctl)(?:$|-|\d)/, key: 'brand:linux' },
  { pattern: /^openssl(?:$|-|\d)/, key: 'brand:openssl' },
  { pattern: /^jq(?:$|-|\d)/, key: 'brand:json' },
  { pattern: /^yq(?:$|-|\d)/, key: 'brand:yaml' },
]);

export function normalizeSlug(value) {
  return String(value || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '-');
}

export function resolveCategoryIconKey(categorySlug) {
  const normalized = normalizeSlug(String(categorySlug || '').split('/')[0]);
  if (!normalized) return 'lucide:Terminal';
  return CATEGORY_ICON_KEYS[normalized] || 'lucide:Terminal';
}

export function resolveCommandIconKey(commandSlug, categorySlug) {
  const normalizedCmd = normalizeSlug(commandSlug);
  if (normalizedCmd) {
    for (const rule of COMMAND_PREFIX_RULES) {
      if (rule.pattern.test(normalizedCmd)) {
        return { key: rule.key, matchedBy: 'command' };
      }
    }
  }
  return {
    key: resolveCategoryIconKey(categorySlug),
    matchedBy: 'category',
  };
}
