'use client';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { forwardRef } from 'react';

export const Sheet = DialogPrimitive.Root;
export const SheetTrigger = DialogPrimitive.Trigger;
export const SheetClose = DialogPrimitive.Close;
export const SheetPortal = DialogPrimitive.Portal;

export const SheetOverlay = forwardRef(function SheetOverlay({ className = '', ...props }, ref) {
  return (
    <DialogPrimitive.Overlay
      ref={ref}
      className={`ca-sheet-overlay ${className}`.trim()}
      {...props}
    />
  );
});

const SIDE_MAP = {
  right: 'ca-sheet-right',
  left: 'ca-sheet-left',
  bottom: 'ca-sheet-bottom',
};

export const SheetContent = forwardRef(function SheetContent(
  { side = 'right', className = '', children, showCloseButton = true, ...props },
  ref
) {
  const sideCls = SIDE_MAP[side] || SIDE_MAP.right;
  return (
    <SheetPortal>
      <SheetOverlay />
      <DialogPrimitive.Content
        ref={ref}
        className={`ca-sheet-content ${sideCls} ${className}`.trim()}
        {...props}
      >
        {children}
        {showCloseButton && (
          <DialogPrimitive.Close
            className="ca-dialog-close ca-press min-w-[36px] min-h-[36px]"
            aria-label="Close panel"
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
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </DialogPrimitive.Close>
        )}
      </DialogPrimitive.Content>
    </SheetPortal>
  );
});

export function SheetHeader({ className = '', ...props }) {
  return <div className={`ca-dialog-header ${className}`.trim()} {...props} />;
}

export const SheetTitle = forwardRef(function SheetTitle({ className = '', ...props }, ref) {
  return (
    <DialogPrimitive.Title ref={ref} className={`ca-dialog-title ${className}`.trim()} {...props} />
  );
});

export const SheetDescription = forwardRef(function SheetDescription(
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
