'use client';
import { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/Dialog.jsx';

const INSTALL_DISMISSED_KEY = 'ca_install_dismissed';

export default function InstallAppButton({ className = '', variant = 'pill' }) {
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [isStandalone, setIsStandalone] = useState(false);
  const [isIOS, setIsIOS] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [showIOSModal, setShowIOSModal] = useState(false);

  useEffect(() => {
    try {
      if (variant === 'pill' && window.localStorage.getItem(INSTALL_DISMISSED_KEY) === '1') {
        setDismissed(true);
      }
    } catch {
      // ignore storage access issues
    }
    const checkStandalone = () => {
      const isDisplayStandalone = window.matchMedia('(display-mode: standalone)').matches;
      const isNavStandalone = window.navigator.standalone === true;
      setIsStandalone(Boolean(isDisplayStandalone || isNavStandalone));
    };

    checkStandalone();
    const mediaQuery = window.matchMedia('(display-mode: standalone)');
    mediaQuery.addEventListener('change', checkStandalone);

    const userAgent = window.navigator.userAgent.toLowerCase();
    const isAppleDevice = /iphone|ipad|ipod/.test(userAgent);
    const isSafari =
      /safari/.test(userAgent) && !/crios|fxios|edgios|chrome|android/.test(userAgent);
    setIsIOS(isAppleDevice && isSafari);

    const handleBeforeInstallPrompt = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);

    return () => {
      mediaQuery.removeEventListener('change', checkStandalone);
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    };
  }, [variant]);

  if (isStandalone || (variant === 'pill' && dismissed)) {
    return null;
  }

  const handleDismissPill = (e) => {
    e.stopPropagation();
    setDismissed(true);
    try {
      window.localStorage.setItem(INSTALL_DISMISSED_KEY, '1');
    } catch {
      // ignore
    }
  };

  if (!deferredPrompt && !isIOS && variant !== 'settings') {
    return null;
  }

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === 'accepted') {
        setDeferredPrompt(null);
      }
    } else if (isIOS) {
      setShowIOSModal(true);
    }
  };

  const variantCls =
    variant === 'drawer'
      ? 'w-full justify-center bg-accent-primary text-accent-foreground border-0 px-4 py-2.5 text-[14px] font-semibold min-h-[44px] mt-2 hover:brightness-110'
      : variant === 'settings'
        ? 'bg-accent-primary text-accent-foreground border-0 px-4 py-2 text-[13px] font-semibold min-h-[44px] hover:brightness-110'
        : 'bg-elevated text-accent-primary border border-border-subtle px-3 py-1.5 text-[13px] font-medium min-h-[36px] hover:bg-hover hover:border-accent-primary/60';

  return (
    <>
      <div className="inline-flex items-center">
        <button
          type="button"
          onClick={handleInstallClick}
          className={`ca-press inline-flex items-center gap-1.5 rounded-[var(--radius-sm)] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary ${variantCls} ${
            variant === 'pill' ? 'rounded-r-none border-r-0' : ''
          } ${className}`.trim()}
          aria-label="Install CommandAtlas"
        >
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
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
            <polyline points="7 10 12 15 17 10" />
            <line x1="12" y1="15" x2="12" y2="3" />
          </svg>
          <span>Install</span>
        </button>
        {variant === 'pill' && (
          <button
            type="button"
            onClick={handleDismissPill}
            aria-label="Dismiss install prompt"
            title="Dismiss install prompt"
            className="ca-press inline-flex items-center justify-center min-h-[36px] px-2 rounded-r-[var(--radius-sm)] bg-elevated text-text-muted border border-border-subtle hover:bg-hover hover:text-text-primary text-[14px] leading-none cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary"
          >
            &times;
          </button>
        )}
      </div>

      <Dialog open={showIOSModal} onOpenChange={setShowIOSModal}>
        <DialogContent className="max-w-[380px]">
          <DialogHeader>
            <DialogTitle>Install CommandAtlas</DialogTitle>
            <DialogDescription>
              To install CommandAtlas as a standalone app on your iPhone or iPad:
            </DialogDescription>
          </DialogHeader>

          <ol className="m-0 mb-4 pl-5 text-[13px] leading-relaxed text-text-primary flex flex-col gap-2">
            <li>
              Tap the <strong>Share</strong> button{' '}
              <span className="font-bold text-accent-primary" aria-hidden="true">
                ⎋
              </span>{' '}
              in Safari&apos;s toolbar.
            </li>
            <li>
              Scroll down and select <strong>&quot;Add to Home Screen&quot;</strong>{' '}
              <span className="font-bold text-accent-primary" aria-hidden="true">
                ⊕
              </span>
              .
            </li>
            <li>
              Tap <strong>&quot;Add&quot;</strong> in the top-right corner.
            </li>
          </ol>

          <button
            type="button"
            onClick={() => setShowIOSModal(false)}
            className="ca-press ca-btn-primary w-full rounded-[var(--radius-sm)] py-2.5 text-[14px] font-semibold cursor-pointer min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary"
          >
            Got it
          </button>
        </DialogContent>
      </Dialog>
    </>
  );
}
