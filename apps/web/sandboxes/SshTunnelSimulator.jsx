'use client';

import React, { useMemo, useState } from 'react';
import './SshTunnelSimulator.css';

const PRESETS = {
  local: {
    mode: 'L',
    label: 'Local (-L) DB Tunnel',
    sshUser: 'deploy',
    bastion: 'bastion.prod.internal',
    jumpHost: '',
    bindHost: '127.0.0.1',
    localPort: '5432',
    remoteHost: 'db.private.internal',
    remotePort: '5432',
  },
  remote: {
    mode: 'R',
    label: 'Remote (-R) Webhook',
    sshUser: 'dev',
    bastion: 'edge.example.com',
    jumpHost: '',
    bindHost: '127.0.0.1',
    localPort: '3000',
    remoteHost: 'localhost',
    remotePort: '9090',
  },
  dynamic: {
    mode: 'D',
    label: 'Dynamic (-D) SOCKS',
    sshUser: 'ops',
    bastion: 'jump.internal',
    jumpHost: 'gw.corp.internal',
    bindHost: '127.0.0.1',
    localPort: '1080',
    remoteHost: '*.internal',
    remotePort: 'any',
  },
};

export default function SshTunnelSimulator() {
  const [presetKey, setPresetKey] = useState('local');
  const [mode, setMode] = useState(PRESETS.local.mode);
  const [sshUser, setSshUser] = useState(PRESETS.local.sshUser);
  const [bastion, setBastion] = useState(PRESETS.local.bastion);
  const [jumpHost, setJumpHost] = useState(PRESETS.local.jumpHost);
  const [bindHost, setBindHost] = useState(PRESETS.local.bindHost);
  const [localPort, setLocalPort] = useState(PRESETS.local.localPort);
  const [remoteHost, setRemoteHost] = useState(PRESETS.local.remoteHost);
  const [remotePort, setRemotePort] = useState(PRESETS.local.remotePort);
  const [copied, setCopied] = useState(false);

  const applyPreset = (key) => {
    const p = PRESETS[key];
    setPresetKey(key);
    setMode(p.mode);
    setSshUser(p.sshUser);
    setBastion(p.bastion);
    setJumpHost(p.jumpHost);
    setBindHost(p.bindHost);
    setLocalPort(p.localPort);
    setRemoteHost(p.remoteHost);
    setRemotePort(p.remotePort);
    setCopied(false);
  };

  const tunnelSpec = useMemo(() => {
    const cleanUser = sshUser.trim() || 'user';
    const cleanBastion = bastion.trim() || 'bastion.example.com';
    const cleanBind = bindHost.trim() || '127.0.0.1';
    const cleanLocal = localPort.trim() || '8080';
    const cleanRemoteHost = remoteHost.trim() || 'localhost';
    const cleanRemotePort = remotePort.trim() || '80';
    const jumpFlag = jumpHost.trim() ? `-J ${jumpHost.trim()} ` : '';

    let forwardFlag = '';
    let summary = '';
    let warning = '';

    if (mode === 'L') {
      const prefix = cleanBind === '127.0.0.1' ? '' : `${cleanBind}:`;
      forwardFlag = `-L ${prefix}${cleanLocal}:${cleanRemoteHost}:${cleanRemotePort}`;
      summary = `Connect locally to ${cleanBind}:${cleanLocal} -> encrypted SSH -> ${cleanBastion} -> ${cleanRemoteHost}:${cleanRemotePort}.`;
      if (cleanBind === '0.0.0.0') {
        warning = '0.0.0.0 exposes the forwarded local port to other machines on your LAN.';
      }
    } else if (mode === 'R') {
      forwardFlag = `-R ${cleanRemotePort}:${cleanRemoteHost}:${cleanLocal}`;
      summary = `Bind ${cleanRemoteHost}:${cleanRemotePort} on ${cleanBastion} -> encrypted SSH -> your local ${cleanBind}:${cleanLocal}.`;
      if (cleanRemoteHost === '0.0.0.0') {
        warning = 'Remote wildcard binds require GatewayPorts enabled on sshd_config.';
      }
    } else {
      const prefix = cleanBind === '127.0.0.1' ? '' : `${cleanBind}:`;
      forwardFlag = `-D ${prefix}${cleanLocal}`;
      summary = `Open a local SOCKS5 proxy at ${cleanBind}:${cleanLocal} routing dynamic traffic through ${cleanBastion}.`;
    }

    return {
      command: `ssh -N ${jumpFlag}${forwardFlag} ${cleanUser}@${cleanBastion}`,
      summary,
      warning,
    };
  }, [mode, sshUser, bastion, jumpHost, bindHost, localPort, remoteHost, remotePort]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(tunnelSpec.command);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      setCopied(false);
    }
  };

  const arrowLeftToRight = mode === 'L' || mode === 'D';

  return (
    <section className="sts-root" aria-label="SSH Tunnel Simulator">
      <header className="sts-header">
        <div>
          <p className="sts-eyebrow">SANDBOX 04 / PORT FORWARDING</p>
          <h2 className="sts-title">SSH Tunnel Simulator</h2>
        </div>
        <div className="sts-presets">
          {Object.entries(PRESETS).map(([key, item]) => (
            <button
              key={key}
              type="button"
              className={`sts-pill ${presetKey === key ? 'is-active' : ''}`}
              onClick={() => applyPreset(key)}
            >
              {item.label}
            </button>
          ))}
        </div>
      </header>

      {/* SVG Topology Diagram */}
      <div className="sts-svg-wrap">
        <svg
          viewBox="0 0 840 165"
          className="sts-svg"
          role="img"
          aria-label="SSH tunnel topology diagram"
        >
          <defs>
            <marker
              id="sts-arrow"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#a3e635" />
            </marker>
          </defs>

          {/* Client Node */}
          <rect x="24" y="34" width="210" height="94" rx="10" className="sts-box" />
          <text x="40" y="60" className="sts-tag">
            CLIENT / LOCAL
          </text>
          <text x="40" y="88" className="sts-node-title">
            {bindHost || '127.0.0.1'}:{localPort || '8080'}
          </text>
          <text x="40" y="110" className="sts-node-sub">
            {mode === 'D' ? 'SOCKS5 Proxy' : 'Local Endpoint'}
          </text>

          {/* SSH Link */}
          <line
            x1={arrowLeftToRight ? 240 : 302}
            y1="81"
            x2={arrowLeftToRight ? 298 : 240}
            y2="81"
            className="sts-link"
            markerEnd="url(#sts-arrow)"
          />
          <text x="270" y="66" textAnchor="middle" className="sts-flag">
            -{mode}
          </text>

          {/* Bastion Node */}
          <rect x="306" y="34" width="228" height="94" rx="10" className="sts-box is-bastion" />
          <text x="322" y="60" className="sts-tag">
            BASTION / SSHD
          </text>
          <text x="322" y="88" className="sts-node-title">
            {bastion || 'bastion.example.com'}
          </text>
          <text x="322" y="110" className="sts-node-sub">
            {jumpHost.trim() ? `via -J ${jumpHost.trim()}` : 'Direct SSH hop'}
          </text>

          {/* Target Link */}
          <line
            x1={mode === 'R' ? 602 : 540}
            y1="81"
            x2={mode === 'R' ? 544 : 602}
            y2="81"
            className="sts-link"
            markerEnd="url(#sts-arrow)"
          />
          <text x="572" y="66" textAnchor="middle" className="sts-flag">
            {mode === 'D' ? 'NET' : 'TCP'}
          </text>

          {/* Target Node */}
          <rect x="606" y="34" width="210" height="94" rx="10" className="sts-box" />
          <text x="622" y="60" className="sts-tag">
            TARGET NETWORK
          </text>
          <text x="622" y="88" className="sts-node-title">
            {mode === 'D'
              ? 'Dynamic Destinations'
              : `${remoteHost || 'localhost'}:${remotePort || '80'}`}
          </text>
          <text x="622" y="110" className="sts-node-sub">
            {mode === 'R' ? 'Exposed Remote Port' : 'Private Upstream'}
          </text>
        </svg>
      </div>

      {/* Controls */}
      <div className="sts-form-grid">
        <label className="sts-field">
          Mode
          <select className="sts-input" value={mode} onChange={(e) => setMode(e.target.value)}>
            <option value="L">-L (Local Forwarding)</option>
            <option value="R">-R (Remote Forwarding)</option>
            <option value="D">-D (Dynamic SOCKS)</option>
          </select>
        </label>
        <label className="sts-field">
          SSH User
          <input
            className="sts-input sts-mono"
            value={sshUser}
            onChange={(e) => setSshUser(e.target.value)}
          />
        </label>
        <label className="sts-field">
          Bastion Host
          <input
            className="sts-input sts-mono"
            value={bastion}
            onChange={(e) => setBastion(e.target.value)}
          />
        </label>
        <label className="sts-field">
          Jump Host (-J, optional)
          <input
            className="sts-input sts-mono"
            value={jumpHost}
            onChange={(e) => setJumpHost(e.target.value)}
            placeholder="gw.corp.internal"
          />
        </label>
        <label className="sts-field">
          Bind Host
          <input
            className="sts-input sts-mono"
            value={bindHost}
            onChange={(e) => setBindHost(e.target.value)}
          />
        </label>
        <label className="sts-field">
          Local Port
          <input
            className="sts-input sts-mono"
            value={localPort}
            onChange={(e) => setLocalPort(e.target.value)}
          />
        </label>
        <label className="sts-field">
          Target Host
          <input
            className="sts-input sts-mono"
            value={remoteHost}
            onChange={(e) => setRemoteHost(e.target.value)}
            disabled={mode === 'D'}
          />
        </label>
        <label className="sts-field">
          Target Port
          <input
            className="sts-input sts-mono"
            value={remotePort}
            onChange={(e) => setRemotePort(e.target.value)}
            disabled={mode === 'D'}
          />
        </label>
      </div>

      <p className="sts-summary">{tunnelSpec.summary}</p>
      {tunnelSpec.warning && (
        <div className="sts-warning" role="alert">
          {tunnelSpec.warning}
        </div>
      )}

      <div className="sts-cmd-bar">
        <code>{tunnelSpec.command}</code>
        <button type="button" className="sts-copy-btn" onClick={handleCopy}>
          {copied ? 'Copied' : 'Copy SSH'}
        </button>
      </div>
    </section>
  );
}
