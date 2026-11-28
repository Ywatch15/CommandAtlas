'use client';

/**
 * Shared Kbd primitive for inline shortcut hints across menus, cards, and dialogs.
 */
export default function Kbd({ children, size = 'sm', className = '', ...props }) {
  const sizeCls =
    size === 'md' ? 'text-[12px] px-2 py-1 min-w-[26px]' : 'text-[11px] px-1.5 py-0.5 min-w-[22px]';
  return (
    <kbd
      className={`inline-flex items-center justify-center font-mono leading-none text-text-secondary bg-recessed border border-border-section rounded shadow-[inset_0_-1px_0_var(--border-subtle)] select-none ${sizeCls} ${className}`.trim()}
      {...props}
    >
      {children}
    </kbd>
  );
}
