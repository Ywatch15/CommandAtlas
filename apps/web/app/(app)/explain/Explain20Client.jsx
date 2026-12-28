'use client';

import { useEffect, useState } from 'react';
import ExplainCommandView from '../../../src/explain/ExplainCommandView.jsx';
import { decodeShare } from '../../../src/explain/shellParser.js';
import {
  buildMarkdownEmbed,
  buildShareUrl,
  copyShareText,
  decodeShareState,
} from '../../../src/lib/shareState.js';

export default function Explain20Client() {
  const [initial, setInitial] = useState(null);
  const [toast, setToast] = useState('');

  useEffect(() => {
    let cmd = '';
    try {
      const fromHash = decodeShareState(window.location.hash);
      if (fromHash && typeof fromHash.cmd === 'string') {
        cmd = fromHash.cmd;
      } else {
        const params = new URLSearchParams(window.location.search);
        cmd = decodeShare(params.get('cmd') || '');
      }
    } catch {
      cmd = '';
    }
    setInitial(cmd);
  }, []);

  const flash = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2000);
  };

  const getActiveCmd = () => {
    if (typeof document !== 'undefined') {
      const ta = document.querySelector('.exp-root textarea');
      if (ta && typeof ta.value === 'string' && ta.value.trim()) {
        return ta.value.trim();
      }
    }
    return initial || '';
  };

  const handleShareLink = async () => {
    const cmd = getActiveCmd();
    const url = buildShareUrl('/explain', { v: 1, type: 'explain', cmd });
    if (typeof window !== 'undefined' && window.history?.replaceState) {
      window.history.replaceState(null, '', url);
    }
    const ok = await copyShareText(url);
    flash(ok ? 'Share link copied' : 'Updated URL hash');
  };

  const handleCopyEmbed = async () => {
    const cmd = getActiveCmd();
    const url = buildShareUrl('/explain', { v: 1, type: 'explain', cmd });
    const md = buildMarkdownEmbed('Explain in CommandAtlas', url);
    const ok = await copyShareText(md);
    flash(ok ? 'Markdown embed copied' : 'Could not copy embed');
  };

  if (initial === null) {
    return (
      <div className="exp-root exp-skeleton" data-theme="dark" aria-busy="true">
        <div className="exp-shell">
          <div className="exp-skel-line exp-skel-title" />
          <div className="exp-skel-line" />
          <div className="exp-skel-block" />
        </div>
      </div>
    );
  }

  return (
    <div>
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
      <ExplainCommandView initialCommand={initial} />
    </div>
  );
}
