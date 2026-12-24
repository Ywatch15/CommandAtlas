'use client';
import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import AppShell from '@/components/layout/AppShell.jsx';
import Card from '@/components/ui/Card.jsx';
import Callout from '@/components/ui/Callout.jsx';
import { apiFetch } from '@/lib/api-client.js';

function VerifyEmailInner() {
  const params = useSearchParams();
  const token = params.get('token') || '';
  const [status, setStatus] = useState({ type: 'info', text: 'Verifying your email...' });

  useEffect(() => {
    if (!token) {
      setStatus({ type: 'danger', text: 'Missing verification token.' });
      return;
    }
    let cancelled = false;
    apiFetch('/api/auth/verify-email', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token }),
    })
      .then(async (res) => {
        const data = await res.json();
        if (cancelled) return;
        if (!res.ok) {
          setStatus({
            type: 'danger',
            text: data.error || 'Invalid or expired verification link.',
          });
        } else {
          setStatus({ type: 'info', text: 'Email verified successfully.' });
        }
      })
      .catch(() => {
        if (!cancelled) {
          setStatus({ type: 'danger', text: 'Unable to verify right now. Please try again.' });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [token]);

  return (
    <Card className="p-6 sm:p-7">
      <h1 className="font-display text-[22px] font-medium text-text-primary mb-3">
        Email Verification
      </h1>
      <div role="status" className="mb-5">
        <Callout variant={status.type}>{status.text}</Callout>
      </div>
      <Link href="/account" className="text-[13px] font-medium text-accent-primary hover:underline">
        Go to Account &rarr;
      </Link>
    </Card>
  );
}

export default function VerifyEmailPage() {
  return (
    <AppShell>
      <div className="w-full max-w-[420px] mx-auto py-8 sm:py-12">
        <Suspense fallback={null}>
          <VerifyEmailInner />
        </Suspense>
      </div>
    </AppShell>
  );
}
