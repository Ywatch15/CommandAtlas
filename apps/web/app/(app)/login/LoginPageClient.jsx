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

export default function LoginPageClient() {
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
      const res = await apiFetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Invalid email or password');
      }

      setAuthSession(data.user, data.token, data.offlineGrace || null);
      showToast({ title: 'Signed in', description: data.user?.email || '', variant: 'success' });
      router.push('/account');
    } catch (err) {
      if (err.message === 'Failed to fetch' || err.name === 'TypeError') {
        setError(
          'Unable to connect to the server. CommandAtlas still works offline — check your connection and try again.'
        );
      } else {
        setError(err.message || 'Invalid email or password');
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
            Sign In
          </h1>
          <p className="text-[13.5px] text-text-secondary mb-6">
            Sync bookmarks and notes across devices. Everything continues working offline without an
            account.
          </p>

          {error && (
            <div className="mb-4" role="alert">
              <Callout variant="danger">{error}</Callout>
            </div>
          )}

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div>
              <label
                htmlFor="login-email"
                className="block text-[12px] font-medium text-text-secondary mb-1.5"
              >
                Email
              </label>
              <input
                id="login-email"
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
                  htmlFor="login-password"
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
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                required
                autoComplete="current-password"
                maxLength={72}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 rounded-[var(--radius-sm)] bg-recessed border border-border-subtle text-[14px] text-text-primary focus:outline-none focus:border-accent-primary focus:ring-2 focus:ring-accent-primary/40 box-border"
              />
            </div>

            <div className="flex justify-end -mt-2">
              <Link
                href="/forgot-password"
                className="text-[12px] text-text-muted hover:text-accent-primary hover:underline"
              >
                Forgot password?
              </Link>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="ca-press ca-btn-primary w-full min-h-[44px] py-2.5 rounded-[var(--radius-sm)] text-[14px] font-medium cursor-pointer mt-1 disabled:opacity-60"
            >
              {loading ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          <div className="mt-4 grid grid-cols-2 gap-2">
            <a
              href="/api/auth/oauth/github"
              className="min-h-[40px] flex items-center justify-center rounded-[var(--radius-sm)] border border-border-subtle bg-recessed text-[13px] text-text-primary hover:border-accent-primary no-underline"
            >
              GitHub
            </a>
            <a
              href="/api/auth/oauth/google"
              className="min-h-[40px] flex items-center justify-center rounded-[var(--radius-sm)] border border-border-subtle bg-recessed text-[13px] text-text-primary hover:border-accent-primary no-underline"
            >
              Google
            </a>
          </div>

          <div className="mt-5 pt-4 border-t border-border-subtle flex items-center justify-between gap-2 text-[13px] text-text-muted">
            <span>No account yet?</span>
            <Link href="/signup" className="font-medium text-accent-primary hover:underline">
              Create Account &rarr;
            </Link>
          </div>
        </Card>
      </div>
    </AppShell>
  );
}
