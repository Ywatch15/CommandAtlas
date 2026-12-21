import autossh from './tools/autossh.js';
import scp from './tools/scp.js';
import sftp from './tools/sftp.js';
import sshAdd from './tools/ssh-add.js';
import sshAgent from './tools/ssh-agent.js';
import sshCopyId from './tools/ssh-copy-id.js';
import sshKeygen from './tools/ssh-keygen.js';
import sshKeyscan from './tools/ssh-keyscan.js';
import ssh from './tools/ssh.js';
import sshd from './tools/sshd.js';

export { CATEGORIES } from './tools/categories.js';

export const TOOLS = [
  autossh,
  scp,
  sftp,
  sshAdd,
  sshAgent,
  sshCopyId,
  sshKeygen,
  sshKeyscan,
  ssh,
  sshd,
];

export const TOOL_BY_ID = Object.fromEntries(TOOLS.map((t) => [t.id, t]));
