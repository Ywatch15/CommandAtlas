'use client';
import { useState } from 'react';
import AppShell from '@/components/layout/AppShell.jsx';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { setAuthSession } from '@/lib/auth.js';
import { apiFetch } from '@/lib/api-client.js';

export default function SignupPageClient() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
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

      setAuthSession(data.user, data.token);
      router.push('/settings');
    } catch (err) {
      if (err.message === 'Failed to fetch' || err.name === 'TypeError') {
        setError(
          'Unable to connect to the server. Please check your internet connection or try again later.'
        );
      } else {
        setError(err.message || 'Sign up failed');
      }
    } finally {
      setLoading(false);
    }
  }

  const inputStyle = {
    backgroundColor: 'var(--bg-elevated)',
    color: 'var(--text-primary)',
    border: '1px solid var(--border-subtle)',
    borderRadius: '4px',
    padding: '10px 12px',
    fontSize: '14px',
    width: '100%',
    minHeight: '44px',
    boxSizing: 'border-box',
  };

  return (
    <AppShell sidebarItems={[]}>
      <div
        style={{ maxWidth: '400px', width: '100%', margin: '40px auto', boxSizing: 'border-box' }}
      >
        <h1
          style={{
            fontSize: '24px',
            fontWeight: 500,
            color: 'var(--text-primary)',
            marginBottom: '8px',
          }}
        >
          Create Account
        </h1>
        <p style={{ fontSize: '14px', color: 'var(--text-muted)', marginBottom: '24px' }}>
          Optional account creation. Local data works without an account.
        </p>

        {error && (
          <div
            style={{
              padding: '10px 12px',
              backgroundColor: 'rgba(248, 81, 73, 0.1)',
              border: '1px solid var(--danger)',
              color: 'var(--danger)',
              borderRadius: '4px',
              fontSize: '14px',
              marginBottom: '16px',
            }}
          >
            {error}
          </div>
        )}

        <form
          onSubmit={handleSubmit}
          style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}
        >
          <div>
            <label
              htmlFor="signup-name"
              style={{
                display: 'block',
                fontSize: '12px',
                color: 'var(--text-muted)',
                marginBottom: '6px',
              }}
            >
              Name
            </label>
            <input
              id="signup-name"
              type="text"
              maxLength={50}
              value={name}
              onChange={(e) => setName(e.target.value)}
              style={inputStyle}
            />
          </div>

          <div>
            <label
              htmlFor="signup-email"
              style={{
                display: 'block',
                fontSize: '12px',
                color: 'var(--text-muted)',
                marginBottom: '6px',
              }}
            >
              Email
            </label>
            <input
              id="signup-email"
              type="email"
              required
              maxLength={254}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              style={inputStyle}
            />
          </div>

          <div>
            <label
              htmlFor="signup-password"
              style={{
                display: 'block',
                fontSize: '12px',
                color: 'var(--text-muted)',
                marginBottom: '6px',
              }}
            >
              Password
            </label>
            <input
              id="signup-password"
              type="password"
              required
              minLength={6}
              maxLength={72}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              style={inputStyle}
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            style={{
              backgroundColor: 'var(--accent)',
              color: '#fff',
              border: 'none',
              borderRadius: '4px',
              padding: '10px',
              fontSize: '14px',
              fontWeight: 500,
              minHeight: '44px',
              cursor: loading ? 'wait' : 'pointer',
              marginTop: '8px',
            }}
          >
            {loading ? 'Creating...' : 'Create Account'}
          </button>
        </form>

        <p style={{ fontSize: '13px', color: 'var(--text-muted)', marginTop: '20px' }}>
          Already have an account?{' '}
          <Link href="/login" style={{ color: 'var(--accent)', textDecoration: 'none' }}>
            Sign In
          </Link>
        </p>
      </div>
    </AppShell>
  );
}
