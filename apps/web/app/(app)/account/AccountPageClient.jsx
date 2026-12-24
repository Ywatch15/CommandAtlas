'use client';
import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import AppShell from '@/components/layout/AppShell.jsx';
import Card from '@/components/ui/Card.jsx';
import Callout from '@/components/ui/Callout.jsx';
import { showToast } from '@/components/ui/Toast.jsx';
import { clearAuthSession, getAuthToken } from '@/lib/auth.js';
import { apiFetch } from '@/lib/api-client.js';

export default function AccountPageClient() {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [sessions, setSessions] = useState([]);
  const [currentSessionId, setCurrentSessionId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [confirmDelete, setConfirmDelete] = useState('');
  const [deleting, setDeleting] = useState(false);

  const authHeaders = useCallback(() => {
    const token = getAuthToken();
    return token ? { Authorization: `Bearer ${token}` } : {};
  }, []);

  const loadAccount = useCallback(async () => {
    const token = getAuthToken();
    if (!token) {
      setLoading(false);
      return;
    }
    setError('');
    try {
      const [meRes, sessRes] = await Promise.all([
        apiFetch('/api/auth/me', { headers: authHeaders() }),
        apiFetch('/api/auth/sessions', { headers: authHeaders() }),
      ]);
      if (meRes.status === 401) {
        clearAuthSession();
        setUser(null);
        setLoading(false);
        return;
      }
      const meData = await meRes.json();
      setUser(meData.user || null);
      if (sessRes.ok) {
        const sessData = await sessRes.json();
        setSessions(Array.isArray(sessData.sessions) ? sessData.sessions : []);
        setCurrentSessionId(sessData.currentSessionId || null);
      }
    } catch {
      setError('Unable to reach the server. Local offline data remains safe on this device.');
    } finally {
      setLoading(false);
    }
  }, [authHeaders]);

  useEffect(() => {
    loadAccount();
  }, [loadAccount]);

  async function handleRevokeSession(id) {
    try {
      const res = await apiFetch(`/api/auth/sessions/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: authHeaders(),
      });
      if (!res.ok) throw new Error('Could not revoke session.');
      setSessions((prev) => prev.filter((s) => s.id !== id));
      showToast({ title: 'Session revoked', variant: 'success' });
    } catch (err) {
      showToast({ title: err.message, variant: 'danger' });
    }
  }

  async function handleLogoutAll() {
    try {
      await apiFetch('/api/auth/logout-all', { method: 'POST', headers: authHeaders() });
    } finally {
      clearAuthSession();
      showToast({ title: 'Signed out of all devices', variant: 'success' });
      router.push('/login');
    }
  }

  async function handleExport() {
    try {
      const res = await apiFetch('/api/auth/export', { headers: authHeaders() });
      if (!res.ok) throw new Error('Export failed.');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'commandatlas-account-export.json';
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      showToast({ title: err.message || 'Export failed', variant: 'danger' });
    }
  }

  async function handleDeleteAccount(e) {
    e.preventDefault();
    if (confirmDelete.trim() !== 'DELETE') return;
    setDeleting(true);
    try {
      const res = await apiFetch('/api/auth/account', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json', ...authHeaders() },
        body: JSON.stringify({ confirm: 'DELETE' }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not delete account.');
      clearAuthSession();
      showToast({ title: 'Account deleted', variant: 'success' });
      router.push('/');
    } catch (err) {
      showToast({ title: err.message, variant: 'danger' });
    } finally {
      setDeleting(false);
    }
  }

  return (
    <AppShell>
      <div className="w-full max-w-[720px] mx-auto py-8 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="font-display text-[26px] font-medium text-text-primary">Account</h1>
          <Link href="/profile" className="text-[13px] text-accent-primary hover:underline">
            View learning profile &rarr;
          </Link>
        </div>

        {loading && <Card className="p-6 text-sm text-text-muted">Loading account...</Card>}

        {!loading && !user && (
          <Card className="p-6 space-y-3">
            <p className="text-sm text-text-secondary">
              Sign in to manage linked providers, active sessions, and account data export.
            </p>
            <div className="flex gap-2">
              <Link
                href="/login"
                className="ca-btn-primary px-4 py-2 rounded-[var(--radius-sm)] text-sm font-medium no-underline"
              >
                Sign In
              </Link>
              <Link
                href="/signup"
                className="px-4 py-2 rounded-[var(--radius-sm)] border border-border-subtle text-sm no-underline"
              >
                Create Account
              </Link>
            </div>
          </Card>
        )}

        {error && <Callout variant="danger">{error}</Callout>}

        {!loading && user && (
          <>
            <Card className="p-6 space-y-2">
              <h2 className="text-[16px] font-semibold text-text-primary">Details</h2>
              <p className="text-sm text-text-secondary">
                <strong className="text-text-primary">Name:</strong> {user.name || '—'}
              </p>
              <p className="text-sm text-text-secondary">
                <strong className="text-text-primary">Email:</strong> {user.email}{' '}
                <span className="text-xs text-text-muted">
                  ({user.emailVerifiedAt ? 'Verified' : 'Unverified'})
                </span>
              </p>
              <div className="pt-2">
                <p className="text-sm font-medium text-text-primary mb-1">Linked providers</p>
                {user.oauthAccounts && user.oauthAccounts.length > 0 ? (
                  <ul className="text-sm text-text-secondary list-disc pl-5">
                    {user.oauthAccounts.map((acc) => (
                      <li key={acc.id}>
                        {acc.provider} ({acc.email || 'linked'})
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-xs text-text-muted">No external providers linked.</p>
                )}
              </div>
            </Card>

            <Card className="p-6 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-[16px] font-semibold text-text-primary">Active sessions</h2>
                <button
                  type="button"
                  onClick={handleLogoutAll}
                  className="px-3 py-1.5 rounded-[var(--radius-sm)] border border-border-subtle text-xs font-medium hover:border-red-500/60 cursor-pointer bg-transparent text-text-primary"
                >
                  Log out everywhere
                </button>
              </div>
              {sessions.length === 0 ? (
                <p className="text-xs text-text-muted">No active server sessions found.</p>
              ) : (
                <ul className="space-y-2">
                  {sessions.map((s) => (
                    <li
                      key={s.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius-sm)] border border-border-subtle bg-recessed px-3 py-2 text-xs"
                    >
                      <div>
                        <p className="font-medium text-text-primary">
                          {s.device || 'Browser session'}{' '}
                          {s.id === currentSessionId ? '(this device)' : ''}
                        </p>
                        <p className="text-text-muted">
                          {s.ipAddress || 'Unknown IP'} &middot; Last used{' '}
                          {new Date(s.lastUsedAt).toLocaleString()}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRevokeSession(s.id)}
                        className="px-2.5 py-1 rounded border border-border-subtle text-text-secondary hover:text-text-primary cursor-pointer bg-transparent"
                      >
                        Revoke
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </Card>

            <Card className="p-6 space-y-3">
              <h2 className="text-[16px] font-semibold text-text-primary">Your data</h2>
              <p className="text-xs text-text-muted">
                Download a JSON copy of your account, bookmarks, notes, and learning progress.
              </p>
              <button
                type="button"
                onClick={handleExport}
                className="px-3.5 py-2 rounded-[var(--radius-sm)] border border-border-subtle text-sm font-medium bg-recessed hover:border-accent-primary cursor-pointer text-text-primary"
              >
                Export my data (JSON)
              </button>
            </Card>

            <Card className="p-6 space-y-3 border-red-500/40">
              <h2 className="text-[16px] font-semibold text-red-400">Delete account</h2>
              <p className="text-xs text-text-muted">
                Permanently deletes your cloud account and all synced data. Local offline copies on
                this device are not erased. Type <strong>DELETE</strong> to confirm.
              </p>
              <form onSubmit={handleDeleteAccount} className="flex flex-wrap gap-2">
                <input
                  type="text"
                  aria-label="Type DELETE to confirm"
                  value={confirmDelete}
                  onChange={(e) => setConfirmDelete(e.target.value)}
                  placeholder="Type DELETE"
                  className="min-h-[40px] px-3 rounded-[var(--radius-sm)] bg-recessed border border-border-subtle text-sm text-text-primary"
                />
                <button
                  type="submit"
                  disabled={deleting || confirmDelete.trim() !== 'DELETE'}
                  className="px-4 py-2 rounded-[var(--radius-sm)] bg-red-600 text-white text-sm font-medium cursor-pointer disabled:opacity-50"
                >
                  {deleting ? 'Deleting...' : 'Delete account'}
                </button>
              </form>
            </Card>
          </>
        )}
      </div>
    </AppShell>
  );
}
