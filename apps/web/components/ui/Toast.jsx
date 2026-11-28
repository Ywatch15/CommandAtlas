'use client';
import { useState, useEffect, useCallback } from 'react';

const TOAST_EVENT = 'commandatlas:toast';

/**
 * Triggers a global toast notification from anywhere in client components.
 * @param {{ title: string, description?: string, variant?: 'default' | 'success' | 'warn' | 'danger', duration?: number }} detail
 */
export function showToast(detail) {
  if (typeof window === 'undefined' || !detail?.title) return;
  window.dispatchEvent(new CustomEvent(TOAST_EVENT, { detail }));
}

const VARIANT_STYLES = {
  default: 'border-border-section text-text-primary',
  success: 'border-success/40 text-text-primary',
  warn: 'border-[var(--callout-warn-border)] text-text-primary',
  danger: 'border-[var(--callout-danger-border)] text-text-primary',
};

const DOT_STYLES = {
  default: 'bg-accent-primary',
  success: 'bg-success',
  warn: 'bg-warning',
  danger: 'bg-danger',
};

export function Toast({
  title,
  description = '',
  variant = 'default',
  onDismiss = null,
  className = '',
}) {
  const variantCls = VARIANT_STYLES[variant] || VARIANT_STYLES.default;
  const dotCls = DOT_STYLES[variant] || DOT_STYLES.default;

  return (
    <div
      role="status"
      aria-live="polite"
      className={`ca-reveal pointer-events-auto flex items-start gap-3 rounded-[var(--radius-md)] bg-elevated border px-3.5 py-2.5 shadow-[0_12px_32px_rgba(0,0,0,0.5),inset_0_1px_0_var(--surface-hi)] min-w-[240px] max-w-[360px] ${variantCls} ${className}`.trim()}
    >
      <span className={`mt-1.5 w-2 h-2 rounded-full shrink-0 ${dotCls}`} aria-hidden="true" />
      <div className="flex-1 min-w-0">
        <p className="text-[13px] font-medium text-text-primary leading-snug">{title}</p>
        {description && (
          <p className="text-[12px] text-text-secondary mt-0.5 leading-snug">{description}</p>
        )}
      </div>
      {typeof onDismiss === 'function' && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss notification"
          className="ca-press shrink-0 inline-flex items-center justify-center w-6 h-6 rounded text-text-muted hover:text-text-primary hover:bg-hover cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary"
        >
          <svg
            width="12"
            height="12"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            aria-hidden="true"
          >
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </button>
      )}
    </div>
  );
}

export function ToastViewport() {
  const [toasts, setToasts] = useState([]);

  const dismiss = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  useEffect(() => {
    const onToast = (e) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const item = {
        id,
        title: e.detail.title,
        description: e.detail.description || '',
        variant: e.detail.variant || 'default',
      };
      const duration = e.detail.duration ?? 2400;
      setToasts((prev) => [...prev.slice(-2), item]);
      if (duration > 0) {
        setTimeout(() => dismiss(id), duration);
      }
    };
    window.addEventListener(TOAST_EVENT, onToast);
    return () => window.removeEventListener(TOAST_EVENT, onToast);
  }, [dismiss]);

  if (toasts.length === 0) return null;

  return (
    <div
      aria-label="Notifications"
      className="pointer-events-none fixed bottom-4 right-4 z-[1100] flex flex-col gap-2 pb-[env(safe-area-inset-bottom)] pr-[env(safe-area-inset-right)]"
    >
      {toasts.map((t) => (
        <Toast
          key={t.id}
          title={t.title}
          description={t.description}
          variant={t.variant}
          onDismiss={() => dismiss(t.id)}
        />
      ))}
    </div>
  );
}

export default Toast;
