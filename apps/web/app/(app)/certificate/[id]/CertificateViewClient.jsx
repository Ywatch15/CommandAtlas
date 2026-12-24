'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import AppShell from '@/components/layout/AppShell.jsx';
import Card from '@/components/ui/Card.jsx';
import { apiFetch } from '@/lib/api-client.js';

export default function CertificateViewClient({ id }) {
  const [cert, setCert] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch(`/api/academy/certificates/${encodeURIComponent(id)}`)
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Certificate not found');
        setCert(data.certificate);
      })
      .catch((err) => setError(err.message || 'Certificate not found'))
      .finally(() => setLoading(false));
  }, [id]);

  return (
    <AppShell>
      <div className="w-full max-w-[760px] mx-auto py-10 space-y-5">
        {loading && <Card className="p-6 text-sm text-text-muted">Verifying certificate...</Card>}
        {!loading && error && <Card className="p-6 text-sm text-red-400">{error}</Card>}
        {!loading && cert && (
          <>
            <Card className="p-8 sm:p-10 text-center space-y-4 border-accent-primary/40 print:border-black">
              <p className="text-[11px] uppercase tracking-[0.2em] text-accent-primary">
                CommandAtlas Academy &middot; Course Completion
              </p>
              <h1 className="font-display text-[32px] font-semibold text-text-primary">
                {cert.displayName}
              </h1>
              <p className="text-sm text-text-secondary">
                completed all lessons and module quizzes for
              </p>
              <p className="text-[20px] font-semibold text-text-primary">{cert.courseSlug}</p>
              <p className="text-xs text-text-muted">
                Issued on {new Date(cert.issuedAt).toLocaleDateString()} &middot; Verification ID:{' '}
                <code>{cert.id}</code>
              </p>
              <p className="text-[11px] text-text-muted pt-2">
                This certificate recognizes course completion (not a proctored exam).
              </p>
            </Card>
            <div className="flex flex-wrap justify-center gap-3 print:hidden">
              <button
                type="button"
                onClick={() => window.print()}
                className="ca-btn-primary px-4 py-2 rounded-[var(--radius-sm)] text-sm font-medium cursor-pointer"
              >
                Print / Save as PDF
              </button>
              <Link
                href="/academy"
                className="px-4 py-2 rounded-[var(--radius-sm)] border border-border-subtle text-sm no-underline text-text-primary"
              >
                Explore Academy
              </Link>
            </div>
          </>
        )}
      </div>
    </AppShell>
  );
}
