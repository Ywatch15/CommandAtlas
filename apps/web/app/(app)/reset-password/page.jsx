'use client';
import { Suspense, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import AppShell from '@/components/layout/AppShell.jsx';
import Card from '@/components/ui/Card.jsx';
import Callout from '@/components/ui/Callout.jsx';
import { apiFetch } from '@/lib/api-client.js';

function ResetPasswordInner() {
  const params = useSearchParams();
  const token = params.get('token') || '';
  const [password, setPassword] = useState('');
  const [status, setStatus] = useState({ type: '', text: '' });
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    setStatus({ type: '', text: '' });
    try {
      const res = await apiFetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Invalid or expired reset link.');
      setStatus({ type: 'success', text: data.message || 'Password updated. Please sign in.' });
    } catch (err) {
      setStatus({ type: 'danger', text: err.message || 'Invalid or expired reset link.' });
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card className="p-6 sm:p-7">
      <h1 className="font-display text-[22px] font-medium text-text-primary mb-1.5">
        Set New Password
      </h1>
      <p className="text-[13.5px] text-text-secondary mb-5">
        Choose a passphrase with at least 10 characters. Existing sessions will be signed out.
      </p>
      {status.text && (
        <div className="mb-4" role="alert">
          <Callout variant={status.type === 'success' ? 'info' : 'danger'}>{status.text}</Callout>
        </div>
      )}
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <div>
          <label
            htmlFor="reset-password"
            className="block text-[12px] font-medium text-text-secondary mb-1.5"
          >
            New Password
          </label>
          <input
            id="reset-password"
            type="password"
            required
            minLength={10}
            maxLength={72}
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full min-h-[44px] px-3 py-2 rounded-[var(--radius-sm)] bg-recessed border border-border-subtle text-[14px] text-text-primary box-border"
          />
        </div>
        <button
          type="submit"
          disabled={loading || !token}
          className="ca-press ca-btn-primary w-full min-h-[44px] py-2.5 rounded-[var(--radius-sm)] text-[14px] font-medium cursor-pointer disabled:opacity-60"
        >
          {loading ? 'Updating...' : 'Update Password'}
        </button>
      </form>
      <div className="mt-5 pt-4 border-t border-border-subtle text-[13px]">
        <Link href="/login" className="text-accent-primary hover:underline">
          &larr; Go to Sign In
        </Link>
      </div>
    </Card>
  );
}

export default function ResetPasswordPage() {
  return (
    <AppShell>
      <div className="w-full max-w-[420px] mx-auto py-8 sm:py-12">
        <Suspense fallback={null}>
          <ResetPasswordInner />
        </Suspense>
      </div>
    </AppShell>
  );
}
