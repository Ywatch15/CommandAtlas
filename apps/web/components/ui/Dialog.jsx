'use client';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { forwardRef } from 'react';

export const Dialog = DialogPrimitive.Root;
export const DialogTrigger = DialogPrimitive.Trigger;
export const DialogPortal = DialogPrimitive.Portal;
export const DialogClose = DialogPrimitive.Close;

export const DialogOverlay = forwardRef(function DialogOverlay({ className = '', ...props }, ref) {
  return (
    <DialogPrimitive.Overlay
      ref={ref}
      className={`ca-dialog-overlay ${className}`.trim()}
      {...props}
    />
  );
});

export const DialogContent = forwardRef(function DialogContent(
  { className = '', children, showCloseButton = true, ...props },
  ref
) {
  return (
    <DialogPortal>
      <DialogOverlay />
      <DialogPrimitive.Content
        ref={ref}
        className={`ca-dialog-content ${className}`.trim()}
        {...props}
      >
        {children}
        {showCloseButton && (
          <DialogPrimitive.Close className="ca-dialog-close" aria-label="Close dialog">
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
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </DialogPrimitive.Close>
        )}
      </DialogPrimitive.Content>
    </DialogPortal>
  );
});

export function DialogHeader({ className = '', ...props }) {
  return <div className={`ca-dialog-header ${className}`.trim()} {...props} />;
}

export const DialogTitle = forwardRef(function DialogTitle({ className = '', ...props }, ref) {
  return (
    <DialogPrimitive.Title ref={ref} className={`ca-dialog-title ${className}`.trim()} {...props} />
  );
});

export const DialogDescription = forwardRef(function DialogDescription(
  { className = '', ...props },
  ref
) {
  return (
    <DialogPrimitive.Description
      ref={ref}
      className={`ca-dialog-description ${className}`.trim()}
      {...props}
    />
  );
});
