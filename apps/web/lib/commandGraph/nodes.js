// ─────────────────────────────────────────────────────────────
//  NODE REGISTRY
//  One import per command file. To add a node: create a file in
//  ./commands, import it here and add it to the array. That's it.
// ─────────────────────────────────────────────────────────────
import alias from './commands/alias.js';
import clear from './commands/clear.js';
import date from './commands/date.js';
import dmesg from './commands/dmesg.js';
import echo from './commands/echo.js';
import env from './commands/env.js';
import exportCmd from './commands/export.js';
import grep from './commands/grep.js';
import history from './commands/history.js';
import journalctl from './commands/journalctl.js';
import man from './commands/man.js';
import screen from './commands/screen.js';
import strace from './commands/strace.js';
import su from './commands/su.js';
import sudo from './commands/sudo.js';
import systemctl from './commands/systemctl.js';
import tmux from './commands/tmux.js';
import uptime from './commands/uptime.js';
import watch from './commands/watch.js';
import whoami from './commands/whoami.js';

export const nodes = [
  alias,
  clear,
  date,
  dmesg,
  echo,
  env,
  exportCmd,
  grep,
  history,
  journalctl,
  man,
  screen,
  strace,
  su,
  sudo,
  systemctl,
  tmux,
  uptime,
  watch,
  whoami,
];

export default nodes;
