'use client';
import { useState } from 'react';
import Link from 'next/link';
import AppShell from '@/components/layout/AppShell.jsx';
import Card from '@/components/ui/Card.jsx';
import Callout from '@/components/ui/Callout.jsx';
import { apiFetch } from '@/lib/api-client.js';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    setMessage('');
    try {
      const res = await apiFetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      setMessage(
        data.message || 'If an account matches that email, a password reset link has been sent.'
      );
    } catch {
      setMessage('If an account matches that email, a password reset link has been sent.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <AppShell>
      <div className="w-full max-w-[420px] mx-auto py-8 sm:py-12">
        <Card className="p-6 sm:p-7">
          <h1 className="font-display text-[22px] font-medium text-text-primary mb-1.5">
            Reset Password
          </h1>
          <p className="text-[13.5px] text-text-secondary mb-5">
            Enter your email address and we will send a single-use reset link valid for 1 hour.
          </p>
          {message && (
            <div className="mb-4" role="status">
              <Callout variant="info">{message}</Callout>
            </div>
          )}
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div>
              <label
                htmlFor="forgot-email"
                className="block text-[12px] font-medium text-text-secondary mb-1.5"
              >
                Email
              </label>
              <input
                id="forgot-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 rounded-[var(--radius-sm)] bg-recessed border border-border-subtle text-[14px] text-text-primary box-border"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="ca-press ca-btn-primary w-full min-h-[44px] py-2.5 rounded-[var(--radius-sm)] text-[14px] font-medium cursor-pointer disabled:opacity-60"
            >
              {loading ? 'Sending...' : 'Send Reset Link'}
            </button>
          </form>
          <div className="mt-5 pt-4 border-t border-border-subtle text-[13px]">
            <Link href="/login" className="text-accent-primary hover:underline">
              &larr; Back to Sign In
            </Link>
          </div>
        </Card>
      </div>
    </AppShell>
  );
}
