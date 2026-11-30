'use client';
import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { clearAuthSession, getCurrentUser } from '@/lib/auth.js';
import { ACCOUNT_PREFIXES } from '@/components/layout/navConfig.js';

export default function AccountMenu() {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [user, setUser] = useState(null);
  const rootRef = useRef(null);
  const triggerRef = useRef(null);

  useEffect(() => {
    setUser(getCurrentUser());
    const syncUser = () => setUser(getCurrentUser());
    window.addEventListener('storage', syncUser);
    return () => window.removeEventListener('storage', syncUser);
  }, [pathname]);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) return undefined;

    const handlePointerDown = (e) => {
      if (rootRef.current && !rootRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setOpen(false);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const isAccountActive = ACCOUNT_PREFIXES.some(
    (prefix) => pathname === prefix || pathname?.startsWith(`${prefix}/`)
  );
  const initials = user?.username ? user.username.slice(0, 2).toUpperCase() : null;

  const handleSignOut = () => {
    clearAuthSession();
    setUser(null);
    setOpen(false);
    router.push('/login');
  };

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown' && !open) {
            e.preventDefault();
            setOpen(true);
          }
        }}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Account and settings"
        title={user?.username ? `Account (${user.username})` : 'Account & settings'}
        data-active={isAccountActive ? 'true' : undefined}
        className={`ca-press inline-flex items-center justify-center w-9 h-9 rounded-full border text-[12px] font-mono font-semibold cursor-pointer transition-colors duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary ${
          isAccountActive || open
            ? 'bg-hover border-accent-primary text-accent-primary'
            : 'bg-recessed border-border-subtle text-text-secondary hover:bg-hover hover:border-border-section hover:text-text-primary'
        }`}
      >
        {initials ? (
          <span>{initials}</span>
        ) : (
          <svg
            width="15"
            height="15"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
            <circle cx="12" cy="7" r="4" />
          </svg>
        )}
      </button>

      {open && (
        <div
          role="menu"
          aria-label="Account menu"
          className="absolute right-0 top-full mt-2 w-52 rounded-[var(--radius-md)] border border-border-section bg-surface shadow-[0_16px_40px_rgba(0,0,0,0.75)] p-1.5 z-50"
        >
          <div className="px-2.5 py-1.5 border-b border-border-subtle mb-1">
            <div className="font-mono text-[10.5px] uppercase tracking-[0.09em] text-text-muted">
              {user?.username ? `@${user.username}` : 'Local Workspace'}
            </div>
          </div>

          <Link
            href="/profile"
            role="menuitem"
            className={`flex items-center justify-between px-2.5 py-2 rounded-[var(--radius-sm)] text-[13px] font-medium no-underline hover:no-underline transition-colors duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary ${
              pathname === '/profile'
                ? 'bg-hover text-accent-primary'
                : 'text-text-secondary hover:bg-hover hover:text-text-primary'
            }`}
          >
            <span>Profile</span>
          </Link>

          <Link
            href="/settings"
            role="menuitem"
            className={`flex items-center justify-between px-2.5 py-2 rounded-[var(--radius-sm)] text-[13px] font-medium no-underline hover:no-underline transition-colors duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary ${
              pathname === '/settings'
                ? 'bg-hover text-accent-primary'
                : 'text-text-secondary hover:bg-hover hover:text-text-primary'
            }`}
          >
            <span>Settings</span>
          </Link>

          <div className="my-1 border-t border-border-subtle" />

          {user ? (
            <button
              type="button"
              role="menuitem"
              onClick={handleSignOut}
              className="w-full text-left flex items-center px-2.5 py-2 rounded-[var(--radius-sm)] text-[13px] font-medium text-text-secondary hover:bg-hover hover:text-danger cursor-pointer transition-colors duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary"
            >
              Sign out
            </button>
          ) : (
            <Link
              href="/login"
              role="menuitem"
              className={`flex items-center px-2.5 py-2 rounded-[var(--radius-sm)] text-[13px] font-medium no-underline hover:no-underline transition-colors duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary ${
                pathname === '/login' || pathname === '/signup'
                  ? 'bg-hover text-accent-primary'
                  : 'text-text-secondary hover:bg-hover hover:text-text-primary'
              }`}
            >
              Sign in
            </Link>
          )}
        </div>
      )}
    </div>
  );
}
