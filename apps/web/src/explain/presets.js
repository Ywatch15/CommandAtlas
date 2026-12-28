// High-signal one-liners for the preset chips. Each one is picked to light up a different part of the engine.
export const PRESETS = [
  {
    id: 'logs',
    label: 'Log search pipeline',
    hint: 'bundled flags · glob · 2>/dev/null · 6-stage pipe',
    cmd: 'grep -rniE "error|fatal" **/*.log 2>/dev/null | cut -d: -f1 | sort | uniq -c | sort -rn | head -n 20',
  },
  {
    id: 'cleanup',
    label: 'Destructive cleanup',
    hint: 'sudo rm -rf on globs + chmod 777',
    cmd: 'sudo rm -rf ./build/* ~/.cache/* && chmod -R 777 ./public',
  },
  {
    id: 'kill',
    label: 'Force kill process',
    hint: 'xargs -> kill -9 from a pipe',
    cmd: "ps aux | grep '[n]ode' | awk '{print $2}' | xargs kill -9",
  },
  {
    id: 'push',
    label: 'Git force push',
    hint: 'amend + force push to main',
    cmd: 'git commit --amend --no-edit && git push --force origin main',
  },
  {
    id: 'docker',
    label: 'Docker disk nuke',
    hint: 'prune -af --volumes',
    cmd: 'docker system prune -af --volumes && docker builder prune -af',
  },
  {
    id: 'k8s',
    label: 'K8s pod crash triage',
    hint: 'xargs -> sh -c -> kubectl (nested)',
    cmd: `kubectl get pods -A | grep -E 'CrashLoop|Error|OOMKilled' | awk '{print $1" "$2}' | xargs -n2 sh -c 'kubectl logs -n "$0" "$1" --previous --tail=20'`,
  },
  {
    id: 'ssh',
    label: 'SSH local port tunnel',
    hint: '-fN bundle + -L forward spec',
    cmd: 'ssh -fN -L 5433:db.internal:5432 deploy@bastion.example.com',
  },
  {
    id: 'tar',
    label: 'Tar + gzip + scp stream',
    hint: 'stream to stdout · stderr to file · && chain',
    cmd: 'tar -cvf - ./dist 2>tar.err | gzip -9 | ssh deploy@prod "cat > /srv/releases/dist.tar.gz" && scp -p deploy@prod:/srv/releases/dist.tar.gz ./dist-check.tar.gz',
  },
  {
    id: 'curlsh',
    label: 'curl | sudo bash',
    hint: 'remote code straight into a root shell',
    cmd: 'curl -fsSL https://get.example.com/install.sh | sudo bash',
  },
  {
    id: 'find',
    label: 'find -exec cleanup',
    hint: 'find -> rm delegation',
    cmd: "find . -name '*.tmp' -mtime +7 -exec rm -f {} \\;",
  },
  {
    id: 'subshell',
    label: 'Subshell + env + background',
    hint: '( … ) · VAR=val · nohup · &',
    cmd: '(cd "$APP_DIR" && NODE_ENV=production nohup timeout 8h node server.js > app.log 2>&1 &)',
  },
  {
    id: 'heredoc',
    label: 'Heredoc config write',
    hint: '<< heredoc into a root-owned file',
    cmd: 'sudo tee /etc/hosts.d/dev.conf <<EOF\n127.0.0.1 api.local\n127.0.0.1 db.local\nEOF',
  },
];
