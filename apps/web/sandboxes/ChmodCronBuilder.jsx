'use client';

import React, { useMemo, useState } from 'react';
import './ChmodCronBuilder.css';

const SPECIAL_BITS = [
  { key: 'setuid', label: 'setuid (4)', octal: 4, sym: 's', target: 'owner' },
  { key: 'setgid', label: 'setgid (2)', octal: 2, sym: 's', target: 'group' },
  { key: 'sticky', label: 'sticky (1)', octal: 1, sym: 't', target: 'other' },
];

const ROLES = ['owner', 'group', 'other'];

const CRON_PRESETS = [
  { id: '5m', label: 'Every 5m', expr: '*/5 * * * *' },
  { id: 'hourly', label: 'Hourly', expr: '0 * * * *' },
  { id: 'nightly', label: 'Nightly 02:00', expr: '0 2 * * *' },
  { id: 'weekly', label: 'Weekly Mon', expr: '0 9 * * 1' },
  { id: 'monthly', label: 'Monthly 1st', expr: '0 0 1 * *' },
];

function describeCron(expr) {
  const parts = expr.trim().split(/\s+/);
  if (parts.length !== 5) return 'Enter 5 space-separated fields (min hour dom mon dow).';
  const [min, hour, dom, mon, dow] = parts;

  if (expr === '*/5 * * * *') return 'Runs every 5 minutes, all day.';
  if (expr === '0 * * * *') return 'Runs at minute :00 of every hour.';
  if (expr === '0 2 * * *') return 'Runs daily at 02:00.';
  if (expr === '0 9 * * 1') return 'Runs every Monday at 09:00.';
  if (expr === '0 0 1 * *') return 'Runs on the 1st of every month at 00:00.';

  return `min=${min}, hour=${hour}, day=${dom}, month=${mon}, weekday=${dow}`;
}

function getActiveHours(expr) {
  const parts = expr.trim().split(/\s+/);
  if (parts.length !== 5) return [];
  const hourField = parts[1];

  if (hourField === '*') return Array.from({ length: 24 }, (_, h) => h);
  if (hourField.startsWith('*/')) {
    const step = Math.max(1, Number(hourField.slice(2)) || 1);
    return Array.from({ length: 24 }, (_, h) => h).filter((h) => h % step === 0);
  }
  const parsed = Number(hourField);
  if (!Number.isNaN(parsed) && parsed >= 0 && parsed <= 23) return [parsed];
  return [0];
}

export default function ChmodCronBuilder() {
  const [perms, setPerms] = useState({
    owner: { r: true, w: true, x: true },
    group: { r: true, w: false, x: true },
    other: { r: true, w: false, x: true },
  });
  const [special, setSpecial] = useState({
    setuid: false,
    setgid: false,
    sticky: false,
  });
  const [targetPath, setTargetPath] = useState('deploy.sh');

  const [cronExpr, setCronExpr] = useState('0 2 * * *');
  const [cronJob, setCronJob] = useState('/opt/scripts/backup.sh');
  const [copiedKey, setCopiedKey] = useState('');

  const togglePerm = (role, bit) => {
    setPerms((prev) => ({
      ...prev,
      [role]: { ...prev[role], [bit]: !prev[role][bit] },
    }));
  };

  const toggleSpecial = (key) => {
    setSpecial((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const chmodSummary = useMemo(() => {
    const roleOctal = (role) =>
      (perms[role].r ? 4 : 0) + (perms[role].w ? 2 : 0) + (perms[role].x ? 1 : 0);

    const specOctal =
      (special.setuid ? 4 : 0) + (special.setgid ? 2 : 0) + (special.sticky ? 1 : 0);

    const o = roleOctal('owner');
    const g = roleOctal('group');
    const t = roleOctal('other');
    const hasSpec = specOctal > 0;
    const octal = hasSpec ? `0${specOctal}${o}${g}${t}` : `0${o}${g}${t}`;

    const roleSym = (role, specActive, specChar) => {
      const r = perms[role].r ? 'r' : '-';
      const w = perms[role].w ? 'w' : '-';
      const hasX = perms[role].x;
      let x = hasX ? 'x' : '-';
      if (specActive) {
        x = hasX ? specChar : specChar.toUpperCase();
      }
      return `${r}${w}${x}`;
    };

    const symbolic = `-${roleSym('owner', special.setuid, 's')}${roleSym(
      'group',
      special.setgid,
      's'
    )}${roleSym('other', special.sticky, 't')}`;

    const cleanPath = targetPath.trim() || 'target';
    return {
      octal,
      symbolic,
      command: `chmod ${octal} ${cleanPath}`,
    };
  }, [perms, special, targetPath]);

  const activeHours = useMemo(() => getActiveHours(cronExpr), [cronExpr]);
  const cronSummary = useMemo(() => describeCron(cronExpr), [cronExpr]);
  const crontabLine = `${cronExpr.trim()} ${cronJob.trim() || '/path/to/script.sh'}`;

  const copyText = async (text, key) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(''), 1500);
    } catch {
      setCopiedKey('');
    }
  };

  return (
    <section className="ccb-root" aria-label="chmod and cron Builder">
      <header className="ccb-header">
        <div>
          <p className="ccb-eyebrow">SANDBOX 02 / PERMISSIONS &amp; SCHEDULER</p>
          <h2 className="ccb-title">chmod / cron Builder</h2>
        </div>
      </header>

      <div className="ccb-grid">
        {/* chmod Panel */}
        <div className="ccb-panel">
          <div className="ccb-panel-head">
            <h3>chmod Matrix</h3>
            <code className="ccb-mode-pill">{chmodSummary.symbolic}</code>
          </div>

          <label className="ccb-field-label">
            Target Path
            <input
              type="text"
              className="ccb-input"
              value={targetPath}
              onChange={(e) => setTargetPath(e.target.value)}
              placeholder="deploy.sh"
            />
          </label>

          <div className="ccb-matrix">
            {ROLES.map((role) => (
              <div key={role} className="ccb-role-row">
                <span className="ccb-role-name">{role}</span>
                <div className="ccb-bits">
                  {['r', 'w', 'x'].map((bit) => (
                    <button
                      key={bit}
                      type="button"
                      className={`ccb-bit-btn ${perms[role][bit] ? 'is-on' : ''}`}
                      onClick={() => togglePerm(role, bit)}
                    >
                      {bit}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div className="ccb-special-row">
            {SPECIAL_BITS.map((item) => (
              <button
                key={item.key}
                type="button"
                className={`ccb-chip ${special[item.key] ? 'is-active' : ''}`}
                onClick={() => toggleSpecial(item.key)}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="ccb-output-box">
            <div>
              <span className="ccb-mini-label">Octal: {chmodSummary.octal}</span>
              <code className="ccb-cmd">{chmodSummary.command}</code>
            </div>
            <button
              type="button"
              className="ccb-copy-btn"
              onClick={() => copyText(chmodSummary.command, 'chmod')}
            >
              {copiedKey === 'chmod' ? 'Copied' : 'Copy'}
            </button>
          </div>
        </div>

        {/* cron Panel */}
        <div className="ccb-panel">
          <div className="ccb-panel-head">
            <h3>cron Schedule &amp; 24h Ticks</h3>
            <code className="ccb-mode-pill">{cronExpr || '* * * * *'}</code>
          </div>

          <div className="ccb-presets">
            {CRON_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                className={`ccb-chip ${cronExpr === preset.expr ? 'is-active' : ''}`}
                onClick={() => setCronExpr(preset.expr)}
              >
                {preset.label}
              </button>
            ))}
          </div>

          <div className="ccb-cron-inputs">
            <label className="ccb-field-label">
              Expression (min hour dom mon dow)
              <input
                type="text"
                className="ccb-input ccb-mono"
                value={cronExpr}
                onChange={(e) => setCronExpr(e.target.value)}
              />
            </label>
            <label className="ccb-field-label">
              Command
              <input
                type="text"
                className="ccb-input ccb-mono"
                value={cronJob}
                onChange={(e) => setCronJob(e.target.value)}
              />
            </label>
          </div>

          <p className="ccb-summary">{cronSummary}</p>

          {/* SVG 24-Hour Trigger Timeline */}
          <div className="ccb-svg-wrap">
            <svg
              viewBox="0 0 720 84"
              className="ccb-svg"
              role="img"
              aria-label="24-hour cron trigger timeline"
            >
              <line x1="16" y1="42" x2="704" y2="42" className="ccb-axis" />
              {Array.from({ length: 24 }, (_, hour) => {
                const x = 24 + hour * 29;
                const hit = activeHours.includes(hour);
                return (
                  <g key={hour}>
                    <line
                      x1={x}
                      y1={hit ? 22 : 34}
                      x2={x}
                      y2={50}
                      className={hit ? 'ccb-tick-hit' : 'ccb-tick'}
                    />
                    {hit && <circle cx={x} cy={22} r={5} className="ccb-dot-hit" />}
                    {hour % 3 === 0 && (
                      <text x={x} y={70} textAnchor="middle" className="ccb-hour-label">
                        {String(hour).padStart(2, '0')}
                      </text>
                    )}
                  </g>
                );
              })}
            </svg>
          </div>

          <div className="ccb-output-box">
            <div>
              <span className="ccb-mini-label">Crontab Entry</span>
              <code className="ccb-cmd">{crontabLine}</code>
            </div>
            <button
              type="button"
              className="ccb-copy-btn"
              onClick={() => copyText(crontabLine, 'cron')}
            >
              {copiedKey === 'cron' ? 'Copied' : 'Copy'}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
