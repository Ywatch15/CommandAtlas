'use client';

import { useEffect, useState } from 'react';
import {
  buildMarkdownEmbed,
  buildShareUrl,
  copyShareText,
  decodeShareState,
} from '../../src/lib/shareState.js';
import {
  SDP_KEYS,
  readJSON,
  readString,
  writeJSON,
  writeString,
} from '../../src/system-design/storage.js';

export default function ShareSystemDesignBar() {
  const [toast, setToast] = useState('');

  // Hydrate shared #state=... into localStorage on first load (client only)
  useEffect(() => {
    try {
      const shared = decodeShareState(window.location.hash);
      if (!shared || shared.type !== 'system-design') return;
      if (typeof shared.bp === 'string' && shared.bp) {
        writeString(SDP_KEYS.lastDesign, shared.bp);
        if (shared.edits && typeof shared.edits === 'object') {
          writeJSON(SDP_KEYS.graph(shared.bp), shared.edits);
        }
      }
    } catch {
      /* ignore invalid hash state */
    }
  }, []);

  const flash = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2000);
  };

  const buildPayload = () => {
    const bp = readString(SDP_KEYS.lastDesign, 'edge-cache-sharded-pg');
    const edits = readJSON(SDP_KEYS.graph(bp), {}) || {};
    return { v: 1, type: 'system-design', bp, edits };
  };

  const handleShareLink = async () => {
    const url = buildShareUrl('/system-design', buildPayload());
    if (typeof window !== 'undefined' && window.history?.replaceState) {
      window.history.replaceState(null, '', url);
    }
    const ok = await copyShareText(url);
    flash(ok ? 'Blueprint share link copied' : 'Updated URL hash');
  };

  const handleCopyEmbed = async () => {
    const payload = buildPayload();
    const url = buildShareUrl('/system-design', payload);
    const md = buildMarkdownEmbed(`System Design: ${payload.bp}`, url);
    const ok = await copyShareText(md);
    flash(ok ? 'Markdown embed copied' : 'Could not copy embed');
  };

  return (
    <div
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: 'flex-end',
        gap: 8,
        padding: '8px 16px',
        background: '#080808',
        borderBottom: '1px solid #1f1f1f',
      }}
    >
      {toast && (
        <span style={{ fontSize: 12, color: '#a3e635', marginRight: 'auto' }} role="status">
          {toast}
        </span>
      )}
      <button
        type="button"
        onClick={handleShareLink}
        style={{
          padding: '5px 10px',
          borderRadius: 7,
          border: '1px solid #2b2b2b',
          background: '#111',
          color: '#f5f5f5',
          fontSize: 12,
          cursor: 'pointer',
        }}
      >
        Share Link
      </button>
      <button
        type="button"
        onClick={handleCopyEmbed}
        style={{
          padding: '5px 10px',
          borderRadius: 7,
          border: '1px solid rgba(163,230,53,0.35)',
          background: 'rgba(163,230,53,0.1)',
          color: '#a3e635',
          fontSize: 12,
          fontWeight: 600,
          cursor: 'pointer',
        }}
      >
        Copy Markdown Embed
      </button>
    </div>
  );
}
