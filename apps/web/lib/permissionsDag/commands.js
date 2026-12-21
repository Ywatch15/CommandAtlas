// ─────────────────────────────────────────────────────────────
//  commands.js  –  data for every node in the permission DAG
//  Pure JS: copy this file next to DagShowcase.jsx and you're done.
// ─────────────────────────────────────────────────────────────

export const CATEGORIES = {
  ownership: { label: 'Ownership', color: '#38bdf8' },
  permissions: { label: 'Permission bits', color: '#4ade80' },
  special: { label: 'Special bits', color: '#fb923c' },
  attributes: { label: 'File attributes', color: '#c084fc' },
  acl: { label: 'ACLs', color: '#22d3ee' },
  serialization: { label: 'CLIXML', color: '#f472b6' },
  privilege: { label: 'Privilege', color: '#f87171' },
};

export const COMMANDS = [
  {
    id: 'umask',
    name: 'umask',
    platform: 'Linux / macOS / BSD',
    category: 'permissions',
    summary:
      'Sets the default permission mask for newly created files and directories. The bits in the mask are removed from the default 666 (files) / 777 (directories).',
    syntax: 'umask [-S] [mode]',
    examples: [
      { cmd: 'umask', note: 'Show the current mask (e.g. 0022)' },
      { cmd: 'umask 027', note: 'New files → 640, new dirs → 750' },
      { cmd: 'umask -S u=rwx,g=rx,o=', note: 'Symbolic form' },
    ],
    tip: 'umask is a shell built-in – put it in ~/.profile or /etc/profile to make it permanent.',
  },
  {
    id: 'chgrp',
    name: 'chgrp',
    platform: 'Linux / macOS / BSD',
    category: 'ownership',
    summary:
      'Changes the group that owns a file or directory. You must own the file and be a member of the target group (or be root).',
    syntax: 'chgrp [-R] [-h] group file...',
    examples: [
      { cmd: 'chgrp developers app.log', note: 'Change group of one file' },
      { cmd: 'chgrp -R www-data /var/www', note: 'Recursive change' },
      { cmd: 'chgrp --reference=a.txt b.txt', note: 'Copy group from another file' },
    ],
    tip: 'chown :group file does the same thing – chgrp is just the focused tool.',
  },
  {
    id: 'chown',
    name: 'chown',
    platform: 'Linux / macOS / BSD',
    category: 'ownership',
    summary:
      'Changes the user and/or group that owns a file. Only root can give a file away to another user.',
    syntax: 'chown [-R] [-h] user[:group] file...',
    examples: [
      { cmd: 'sudo chown alice file.txt', note: 'Change owner' },
      { cmd: 'sudo chown alice:staff file.txt', note: 'Owner and group together' },
      { cmd: 'sudo chown -R www-data: /var/www', note: "Owner + that user's login group" },
    ],
    tip: 'Use -h to change a symlink itself instead of its target.',
  },
  {
    id: 'chmod',
    name: 'chmod',
    platform: 'Linux / macOS / BSD',
    category: 'permissions',
    summary:
      'Changes the read / write / execute mode bits for user, group and others. Accepts octal (755) or symbolic (u+x) notation.',
    syntax: 'chmod [-R] mode file...',
    examples: [
      { cmd: 'chmod 644 index.html', note: 'rw-r--r--' },
      { cmd: 'chmod u+x deploy.sh', note: 'Add execute for the owner' },
      { cmd: 'chmod -R g+rwX project/', note: 'Recursive; X = exec only on dirs' },
    ],
    tip: 'Octal: r=4, w=2, x=1. Add a 4th leading digit for setuid(4) / setgid(2) / sticky(1).',
  },
  {
    id: 'setuid',
    name: 'setuid',
    platform: 'Linux / macOS / BSD',
    category: 'special',
    summary:
      'Special bit (octal 4000). An executable with setuid runs with the privileges of its owner instead of the caller – e.g. /usr/bin/passwd.',
    syntax: 'chmod u+s file   |   chmod 4755 file',
    examples: [
      { cmd: 'chmod u+s /usr/local/bin/tool', note: "Set the bit (shows as 's' in ls -l)" },
      { cmd: 'chmod 4755 tool', note: 'Octal form' },
      { cmd: 'find / -perm -4000 -type f 2>/dev/null', note: 'Audit all setuid files' },
    ],
    tip: 'Never setuid shell scripts and audit setuid binaries regularly – they are prime privilege-escalation targets.',
  },
  {
    id: 'setgid',
    name: 'setgid',
    platform: 'Linux / macOS / BSD',
    category: 'special',
    summary:
      "Special bit (octal 2000). On executables it runs with the file's group; on directories, new files inherit the directory's group.",
    syntax: 'chmod g+s path   |   chmod 2775 dir',
    examples: [
      { cmd: 'chmod g+s /srv/shared', note: 'New files inherit the group' },
      { cmd: 'chmod 2775 /srv/shared', note: 'Octal form' },
      { cmd: 'find / -perm -2000 -type d', note: 'List setgid directories' },
    ],
    tip: 'Ideal for shared team folders – combine with a common group and umask 002.',
  },
  {
    id: 'sticky-bit',
    name: 'sticky-bit',
    platform: 'Linux / macOS / BSD',
    category: 'special',
    summary:
      "Special bit (octal 1000) on directories: only a file's owner, the directory owner or root may delete or rename files inside – the reason /tmp is safe.",
    syntax: 'chmod +t dir   |   chmod 1777 dir',
    examples: [
      { cmd: 'chmod +t /srv/dropbox', note: 'Set the sticky bit' },
      { cmd: 'chmod 1777 /srv/dropbox', note: 'World-writable but protected' },
      { cmd: 'ls -ld /tmp', note: "drwxrwxrwt – the trailing 't'" },
    ],
    tip: "A capital 'T' in ls output means sticky is set but 'others' lack execute.",
  },
  {
    id: 'lsattr',
    name: 'lsattr',
    platform: 'Linux (ext2/3/4, xfs, btrfs)',
    category: 'attributes',
    summary:
      'Lists the extended file attributes (immutable, append-only, no-dump, compressed …) that chattr manages.',
    syntax: 'lsattr [-R] [-a] [-d] [file...]',
    examples: [
      { cmd: 'lsattr', note: 'Attributes of the current directory' },
      { cmd: 'lsattr -R /etc', note: 'Recursive listing' },
      { cmd: 'lsattr -d ~/', note: 'Directory itself, not contents' },
    ],
    tip: "Seeing an 'i' flag? That file is immutable – even root can't modify it until chattr -i.",
  },
  {
    id: 'chattr',
    name: 'chattr',
    platform: 'Linux (ext2/3/4, xfs, btrfs)',
    category: 'attributes',
    summary:
      'Changes extended file attributes: make files immutable (+i), append-only (+a), undeletable, compressed, etc. Enforced by the kernel, beyond normal permissions.',
    syntax: 'chattr [-R] [+-=attrs] file...',
    examples: [
      { cmd: 'sudo chattr +i /etc/resolv.conf', note: 'Make immutable' },
      { cmd: 'sudo chattr +a app.log', note: 'Append-only' },
      { cmd: 'sudo chattr -R -i /srv/site', note: 'Remove immutability recursively' },
    ],
    tip: 'Run lsattr first so you know what you are about to change.',
  },
  {
    id: 'chflags',
    name: 'chflags',
    platform: 'macOS / FreeBSD',
    category: 'attributes',
    summary:
      'BSD/macOS counterpart to chattr: sets file flags such as uchg (user immutable), schg (system immutable), hidden and nodump.',
    syntax: 'chflags [-R] flags file...',
    examples: [
      { cmd: 'chflags uchg report.pdf', note: 'Lock the file (user immutable)' },
      { cmd: 'chflags nouchg report.pdf', note: 'Unlock' },
      { cmd: 'chflags hidden ~/Library', note: 'Hide from Finder' },
    ],
    tip: 'View flags with ls -lO on macOS or ls -lo on FreeBSD.',
  },
  {
    id: 'getfacl',
    name: 'getfacl',
    platform: 'Linux / BSD',
    category: 'acl',
    summary:
      'Displays the POSIX Access Control List of files – fine-grained per-user and per-group entries in addition to the classic owner/group/other.',
    syntax: 'getfacl [-R] [-p] file...',
    examples: [
      { cmd: 'getfacl report.txt', note: 'Show ACL entries' },
      { cmd: 'getfacl -R /srv > acl.bak', note: 'Back up ACLs' },
      { cmd: 'getfacl -p file', note: 'Keep leading slashes in paths' },
    ],
    tip: 'Output can be piped straight into setfacl --restore or --set-file=-.',
  },
  {
    id: 'setfacl',
    name: 'setfacl',
    platform: 'Linux / BSD',
    category: 'acl',
    summary:
      'Modifies POSIX ACLs: grant specific users or groups access, set default ACLs for inheritance, and restore ACL backups.',
    syntax: 'setfacl [-R] [-m|-x|-b] acl_spec file...',
    examples: [
      { cmd: 'setfacl -m u:bob:rw report.txt', note: 'Give bob read+write' },
      { cmd: 'setfacl -d -m g:dev:rwx /srv/proj', note: 'Default ACL for new files' },
      { cmd: 'setfacl --restore=acl.bak', note: 'Restore from getfacl backup' },
    ],
    tip: "A '+' at the end of the ls -l mode string means an ACL is present.",
  },
  {
    id: 'takeown',
    name: 'takeown',
    platform: 'Windows',
    category: 'ownership',
    summary:
      'Windows equivalent of chown: makes the current admin the owner of a file or folder so permissions can be repaired.',
    syntax: 'takeown /f path [/r] [/d Y|N] [/a]',
    examples: [
      { cmd: 'takeown /f C:\\data\\file.txt', note: 'Take ownership of a file' },
      { cmd: 'takeown /f C:\\data /r /d Y', note: 'Recursive, answer yes to prompts' },
      { cmd: 'takeown /f C:\\data /a', note: 'Give ownership to Administrators' },
    ],
    tip: "Taking ownership doesn't grant access – follow with icacls to grant permissions.",
  },
  {
    id: 'icacls',
    name: 'icacls',
    platform: 'Windows',
    category: 'acl',
    summary:
      "Displays, modifies, backs up and restores NTFS ACLs. Supports inheritance flags and integrity levels – Windows' chmod + setfacl in one tool.",
    syntax: 'icacls path [/grant|/deny|/remove|/reset|/save|/restore] ...',
    examples: [
      { cmd: 'icacls C:\\data /grant Alice:(OI)(CI)F', note: 'Full control, inherited' },
      { cmd: 'icacls C:\\data /save acl.txt /t', note: 'Back up ACLs' },
      { cmd: 'icacls C:\\data /reset /t', note: 'Reset to inherited defaults' },
    ],
    tip: 'Flags: F full, M modify, RX read & execute, R read, W write.',
  },
  {
    id: 'get-acl',
    name: 'get-acl',
    platform: 'PowerShell',
    category: 'acl',
    summary:
      'Returns a security descriptor object (owner, group, access rules) for a file, folder or registry key.',
    syntax: 'Get-Acl [-Path] <string[]> [-Audit]',
    examples: [
      { cmd: 'Get-Acl C:\\data | Format-List', note: 'View the full ACL' },
      { cmd: '(Get-Acl .\\file.txt).Access', note: 'List access rules' },
      { cmd: 'Get-Acl HKLM:\\SOFTWARE\\MyApp', note: 'Works on registry keys' },
    ],
    tip: 'Because it returns an object, you can modify it in memory then apply it with Set-Acl.',
  },
  {
    id: 'export-clixml',
    name: 'export-clixml',
    platform: 'PowerShell',
    category: 'serialization',
    summary:
      'Serialises PowerShell objects to an XML file (CLIXML) so you can persist things like ACL objects or credentials and restore them later.',
    syntax: '<object> | Export-Clixml -Path <file>',
    examples: [
      { cmd: 'Get-Acl C:\\data | Export-Clixml acl.xml', note: 'Save an ACL snapshot' },
      {
        cmd: 'Get-Credential | Export-Clixml cred.xml',
        note: 'Encrypted with DPAPI (same user & machine)',
      },
      { cmd: 'Get-Process | Export-Clixml procs.xml', note: 'Snapshot any object' },
    ],
    tip: 'Credentials are only decryptable by the same user on the same machine.',
  },
  {
    id: 'import-clixml',
    name: 'import-clixml',
    platform: 'PowerShell',
    category: 'serialization',
    summary:
      'Rebuilds PowerShell objects from a CLIXML file created by Export-Clixml. Rehydrated objects are deserialized copies (no methods).',
    syntax: 'Import-Clixml -Path <file>',
    examples: [
      { cmd: '$acl = Import-Clixml acl.xml', note: 'Load a saved ACL' },
      { cmd: '$cred = Import-Clixml cred.xml', note: 'Reuse a stored credential' },
      { cmd: 'Import-Clixml procs.xml | Sort CPU', note: 'Query a snapshot' },
    ],
    tip: 'Deserialized ACLs lose their methods – rebuild them from the SDDL string before Set-Acl.',
  },
  {
    id: 'set-acl',
    name: 'set-acl',
    platform: 'PowerShell',
    category: 'acl',
    summary:
      'Applies a security descriptor to a file, folder or registry key – use it to copy ACLs between items or commit modified Get-Acl objects.',
    syntax: 'Set-Acl -Path <string> -AclObject <ObjectSecurity>',
    examples: [
      { cmd: 'Set-Acl C:\\b -AclObject (Get-Acl C:\\a)', note: 'Copy permissions a → b' },
      { cmd: '$acl.SetAccessRule($rule); Set-Acl C:\\data $acl', note: 'Apply a modified ACL' },
      { cmd: 'Set-Acl -Path .\\f.txt -AclObject $saved', note: 'Restore from a snapshot' },
    ],
    tip: 'Requires administrative rights or WRITE_DAC on the target.',
  },
  {
    id: 'visudo',
    name: 'visudo',
    platform: 'Linux / macOS / BSD',
    category: 'privilege',
    summary:
      "Safely edits /etc/sudoers: locks the file and validates syntax before saving, so you can't lock yourself out of sudo. sudo itself relies on setuid root.",
    syntax: 'visudo [-c] [-f file] [-s]',
    examples: [
      { cmd: 'sudo visudo', note: 'Edit /etc/sudoers safely' },
      { cmd: 'sudo visudo -f /etc/sudoers.d/deploy', note: 'Edit a drop-in file' },
      { cmd: 'sudo visudo -c', note: 'Check syntax only' },
    ],
    tip: 'Prefer drop-in files under /etc/sudoers.d/ and set EDITOR=nano if you dislike vi.',
  },
];

// Directed edges: source ➜ target  ("you usually learn / use source before target")
export const EDGES = [
  { from: 'umask', to: 'chmod', label: 'default mode' },
  { from: 'chgrp', to: 'chown', label: 'group ⊂ owner' },
  { from: 'chgrp', to: 'chmod', label: 'who the bits apply to' },
  { from: 'chown', to: 'chmod', label: 'who the bits apply to' },

  { from: 'chmod', to: 'setuid', label: 'chmod u+s' },
  { from: 'chmod', to: 'setgid', label: 'chmod g+s' },
  { from: 'chmod', to: 'sticky-bit', label: 'chmod +t' },
  { from: 'setuid', to: 'visudo', label: 'sudo is setuid root' },

  { from: 'chmod', to: 'lsattr', label: 'beyond mode bits' },
  { from: 'lsattr', to: 'chattr', label: 'inspect → change' },
  { from: 'chmod', to: 'chflags', label: 'BSD flags' },

  { from: 'chmod', to: 'getfacl', label: 'finer-grained' },
  { from: 'getfacl', to: 'setfacl', label: 'backup / restore' },

  { from: 'chown', to: 'takeown', label: 'Windows analogue' },
  { from: 'takeown', to: 'icacls', label: 'own → grant' },
  { from: 'chmod', to: 'icacls', label: 'Windows analogue' },
  { from: 'icacls', to: 'get-acl', label: 'object model' },
  { from: 'get-acl', to: 'set-acl', label: 'read → apply' },
  { from: 'get-acl', to: 'export-clixml', label: 'snapshot' },
  { from: 'export-clixml', to: 'import-clixml', label: 'round-trip' },
  { from: 'import-clixml', to: 'set-acl', label: 'restore' },
];
