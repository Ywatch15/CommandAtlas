'use client';

import React, { useState } from 'react';
import { domToPng } from 'modern-screenshot';

export default function CheatCardExportButton({
  targetRef,
  filename = 'commandatlas-cheat-card.png',
  label = 'Export PNG Card',
  className = '',
}) {
  const [status, setStatus] = useState('idle'); // 'idle' | 'exporting' | 'done' | 'error'

  const handleExport = async () => {
    const node = targetRef?.current;
    if (!node || status === 'exporting') return;

    setStatus('exporting');
    try {
      const dataUrl = await domToPng(node, {
        scale: 2,
        backgroundColor: '#050505',
      });

      const link = document.createElement('a');
      link.download = filename;
      link.href = dataUrl;
      link.click();

      setStatus('done');
      setTimeout(() => setStatus('idle'), 1800);
    } catch {
      setStatus('error');
      setTimeout(() => setStatus('idle'), 2200);
    }
  };

  const buttonText =
    status === 'exporting'
      ? 'Rendering PNG...'
      : status === 'done'
        ? 'Downloaded'
        : status === 'error'
          ? 'Export Failed'
          : label;

  return (
    <button
      type="button"
      onClick={handleExport}
      disabled={status === 'exporting'}
      className={className}
      style={{
        background: status === 'done' ? '#a3e635' : 'rgba(163, 230, 53, 0.14)',
        color: status === 'done' ? '#050505' : '#a3e635',
        border: '1px solid #a3e635',
        borderRadius: '8px',
        padding: '7px 13px',
        fontSize: '0.8rem',
        fontWeight: 700,
        cursor: status === 'exporting' ? 'wait' : 'pointer',
      }}
    >
      {buttonText}
    </button>
  );
}
