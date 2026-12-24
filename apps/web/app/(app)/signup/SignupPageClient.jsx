'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import AppShell from '@/components/layout/AppShell.jsx';
import Card from '@/components/ui/Card.jsx';
import Callout from '@/components/ui/Callout.jsx';
import { showToast } from '@/components/ui/Toast.jsx';
import { setAuthSession } from '@/lib/auth.js';
import { apiFetch } from '@/lib/api-client.js';

export default function SignupPageClient() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await apiFetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password }),
      });
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Sign up failed');
      }

      setAuthSession(data.user, data.token, data.offlineGrace || null);
      showToast({
        title: 'Account created',
        description:
          'Check your email to verify your account. Local data will merge automatically.',
        variant: 'success',
      });
      router.push('/account');
    } catch (err) {
      if (err.message === 'Failed to fetch' || err.name === 'TypeError') {
        setError(
          'Unable to connect to the server. Local offline usage remains available without an account.'
        );
      } else {
        setError(err.message || 'Sign up failed');
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <AppShell>
      <div className="w-full max-w-[420px] mx-auto py-8 sm:py-12">
        <Card className="p-6 sm:p-7">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-accent-primary">
            Optional Cloud Sync
          </span>
          <h1 className="font-display text-[24px] font-medium text-text-primary mt-1 mb-1.5 tracking-tight">
            Create Account
          </h1>
          <p className="text-[13.5px] text-text-secondary mb-6">
            Pre-existing offline bookmarks and notes merge into your account automatically on first
            login.
          </p>

          {error && (
            <div className="mb-4" role="alert">
              <Callout variant="danger">{error}</Callout>
            </div>
          )}

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div>
              <label
                htmlFor="signup-name"
                className="block text-[12px] font-medium text-text-secondary mb-1.5"
              >
                Display Name
              </label>
              <input
                id="signup-name"
                type="text"
                autoComplete="name"
                maxLength={50}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Optional (max 50 chars)"
                className="w-full min-h-[44px] px-3 py-2 rounded-[var(--radius-sm)] bg-recessed border border-border-subtle text-[14px] text-text-primary focus:outline-none focus:border-accent-primary focus:ring-2 focus:ring-accent-primary/40 box-border"
              />
            </div>

            <div>
              <label
                htmlFor="signup-email"
                className="block text-[12px] font-medium text-text-secondary mb-1.5"
              >
                Email
              </label>
              <input
                id="signup-email"
                type="email"
                required
                autoComplete="email"
                maxLength={254}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 rounded-[var(--radius-sm)] bg-recessed border border-border-subtle text-[14px] text-text-primary focus:outline-none focus:border-accent-primary focus:ring-2 focus:ring-accent-primary/40 box-border"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="signup-password"
                  className="block text-[12px] font-medium text-text-secondary"
                >
                  Password
                </label>
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="text-[11.5px] text-accent-primary hover:underline bg-transparent border-0 cursor-pointer p-0"
                >
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>
              <input
                id="signup-password"
                type={showPassword ? 'text' : 'password'}
                required
                autoComplete="new-password"
                minLength={10}
                maxLength={72}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="10 to 72 characters"
                className="w-full min-h-[44px] px-3 py-2 rounded-[var(--radius-sm)] bg-recessed border border-border-subtle text-[14px] text-text-primary focus:outline-none focus:border-accent-primary focus:ring-2 focus:ring-accent-primary/40 box-border"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="ca-press ca-btn-primary w-full min-h-[44px] py-2.5 rounded-[var(--radius-sm)] text-[14px] font-medium cursor-pointer mt-1 disabled:opacity-60"
            >
              {loading ? 'Creating...' : 'Create Account'}
            </button>
          </form>

          <div className="mt-5 pt-4 border-t border-border-subtle flex items-center justify-between gap-2 text-[13px] text-text-muted">
            <span>Already have an account?</span>
            <Link href="/login" className="font-medium text-accent-primary hover:underline">
              Sign In &rarr;
            </Link>
          </div>
        </Card>
      </div>
    </AppShell>
  );
}
