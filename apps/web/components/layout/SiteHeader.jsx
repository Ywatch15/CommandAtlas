'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import './SiteHeader.css';

export default function SiteHeader({
  onOpenSearch = () => {},
  onInstallPwa = null,
  onOpenDisplayPrefs = () => {},
}) {
  const [menuOpen, setMenuOpen] = useState(false);

  const closeMenu = () => setMenuOpen(false);

  return (
    <header className="cah-root">
      <div className="cah-inner">
        <Link href="/" className="cah-brand" onClick={closeMenu}>
          <img
            src="/icons/logo-mark.svg"
            alt="CommandAtlas logo"
            width={34}
            height={34}
            className="cah-logo-img"
          />
          <span className="cah-wordmark">
            Command<span className="cah-accent">Atlas</span>
          </span>
        </Link>

        <button type="button" className="cah-search-trigger" onClick={onOpenSearch}>
          <span className="cah-search-text">Search commands, tasks, errors…</span>
          <kbd className="cah-kbd">⌘K</kbd>
        </button>

        <nav className="cah-nav" aria-label="Primary navigation">
          <Link href="/categories" className="cah-nav-link">
            Browse
          </Link>
          <Link href="/roadmaps" className="cah-nav-link">
            Learn
          </Link>
          <Link href="/explain" className="cah-nav-link">
            Explain
          </Link>
          <Link href="/war-room" className="cah-nav-link">
            War-Room
          </Link>
          <Link href="/build" className="cah-nav-link">
            Tools
          </Link>
        </nav>

        <div className="cah-actions">
          <span className="cah-stat-pill">120 Errors</span>
          <span className="cah-stat-pill">40 Visuals</span>

          {onInstallPwa && (
            <button type="button" className="cah-btn-install" onClick={onInstallPwa}>
              Install
            </button>
          )}

          <button type="button" className="cah-btn-icon" onClick={onOpenSearch} aria-label="Search">
            ⌕
          </button>

          <button
            type="button"
            className="cah-btn-prefs"
            onClick={onOpenDisplayPrefs}
            aria-label="Display preferences"
          >
            Aa
          </button>

          <button
            type="button"
            className="cah-menu-toggle"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-expanded={menuOpen}
            aria-label="Toggle navigation menu"
          >
            {menuOpen ? '✕' : '☰'}
          </button>
        </div>
      </div>

      {menuOpen && (
        <div className="cah-mobile-drawer">
          <button
            type="button"
            className="cah-mobile-search"
            onClick={() => {
              closeMenu();
              onOpenSearch();
            }}
          >
            <span>Search commands, tasks, errors…</span>
            <kbd className="cah-kbd">⌘K</kbd>
          </button>

          <nav className="cah-mobile-nav" aria-label="Mobile navigation">
            <Link href="/categories" className="cah-mobile-link" onClick={closeMenu}>
              Browse Commands
            </Link>
            <Link href="/roadmaps" className="cah-mobile-link" onClick={closeMenu}>
              Learn &amp; Roadmaps
            </Link>
            <Link href="/explain" className="cah-mobile-link" onClick={closeMenu}>
              Explain Command 2.0
            </Link>
            <Link href="/war-room" className="cah-mobile-link" onClick={closeMenu}>
              Incident War-Room
            </Link>
            <Link href="/build" className="cah-mobile-link" onClick={closeMenu}>
              Command Builder &amp; Labs
            </Link>
            <Link href="/errors" className="cah-mobile-link" onClick={closeMenu}>
              Error Decoder (120)
            </Link>
          </nav>

          <div className="cah-mobile-footer">
            <span className="cah-stat-pill is-visible">120 Errors</span>
            <span className="cah-stat-pill is-visible">40 Visuals</span>
            {onInstallPwa && (
              <button type="button" className="cah-btn-install is-visible" onClick={onInstallPwa}>
                Install PWA
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
