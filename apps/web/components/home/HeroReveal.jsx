'use client';
import { useState, useEffect, useCallback, useRef } from 'react';

const SEEN_KEY = 'ca_hero_reveal_seen';
const LETTERS = 'CommandAtlas'.split('');

/**
 * #1 Expanding Hero Reveal (Home page, first visit per session).
 * - Snapshot-free: real hero stays in SSR HTML underneath; overlay only masks it.
 * - pointer-events: none and aria-hidden from frame 0; unmounts on completion or skip.
 */
export default function HeroReveal({ heroRef, active }) {
  const [phase, setPhase] = useState('idle'); // 'idle' | 'wordmark' | 'frame' | 'expand' | 'done'
  const timersRef = useRef([]);

  const cleanupHeroClip = useCallback(() => {
    const el = heroRef?.current;
    if (el) {
      el.style.clipPath = '';
      el.style.transition = '';
      el.style.willChange = '';
    }
  }, [heroRef]);

  const finish = useCallback(() => {
    for (const id of timersRef.current) clearTimeout(id);
    timersRef.current = [];
    cleanupHeroClip();
    setPhase('done');
  }, [cleanupHeroClip]);

  useEffect(() => {
    if (!active || typeof window === 'undefined') return undefined;

    try {
      if (sessionStorage.getItem(SEEN_KEY)) {
        setPhase('done');
        return undefined;
      }
      sessionStorage.setItem(SEEN_KEY, '1');
    } catch {
      setPhase('done');
      return undefined;
    }

    const heroEl = heroRef?.current;
    if (heroEl) {
      heroEl.style.willChange = 'clip-path';
      heroEl.style.clipPath = 'inset(calc(50vh - 110px) calc(50vw - 180px) round 16px)';
    }

    setPhase('wordmark');

    const t1 = setTimeout(() => setPhase('frame'), 900);
    const t2 = setTimeout(() => {
      setPhase('expand');
      if (heroEl) {
        heroEl.style.transition = 'clip-path 950ms cubic-bezier(0.2, 0.8, 0.2, 1)';
        heroEl.style.clipPath = 'inset(0px 0px round 0px)';
      }
    }, 1200);
    const t3 = setTimeout(finish, 2200);

    timersRef.current = [t1, t2, t3];

    const onSkip = () => finish();
    window.addEventListener('click', onSkip, { passive: true, once: true });
    window.addEventListener('keydown', onSkip, { passive: true, once: true });
    window.addEventListener('scroll', onSkip, { passive: true, once: true });
    window.addEventListener('wheel', onSkip, { passive: true, once: true });
    window.addEventListener('touchstart', onSkip, { passive: true, once: true });

    return () => {
      for (const id of timersRef.current) clearTimeout(id);
      timersRef.current = [];
      cleanupHeroClip();
      window.removeEventListener('click', onSkip);
      window.removeEventListener('keydown', onSkip);
      window.removeEventListener('scroll', onSkip);
      window.removeEventListener('wheel', onSkip);
      window.removeEventListener('touchstart', onSkip);
    };
  }, [active, finish, cleanupHeroClip, heroRef]);

  if (phase === 'idle' || phase === 'done') return null;

  return (
    <div
      aria-hidden="true"
      data-testid="ca-hero-reveal-overlay"
      className={`ca-hero-reveal ca-hero-reveal-${phase}`}
    >
      <div className="ca-hero-reveal-frame" />
      <div className="ca-hero-reveal-wordmark">
        {LETTERS.map((ch, idx) => (
          <span
            key={idx}
            className="ca-hero-reveal-letter"
            style={{ animationDelay: `${idx * 45}ms` }}
          >
            {ch}
          </span>
        ))}
      </div>
    </div>
  );
}
