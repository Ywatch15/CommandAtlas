'use client';
import { forwardRef } from 'react';
import { Command as CommandPrimitive } from 'cmdk';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from './Dialog.jsx';

export const Command = forwardRef(function Command({ className = '', ...props }, ref) {
  return <CommandPrimitive ref={ref} className={`ca-cmdk-root ${className}`.trim()} {...props} />;
});

export function CommandDialog({
  open,
  onOpenChange,
  title = 'Command Palette',
  description = 'Search commands, categories, practice scenarios, and actions',
  shouldFilter = true,
  loop = true,
  children,
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="ca-cmdk-dialog-content" showCloseButton={false}>
        <DialogTitle className="ca-sr-only">{title}</DialogTitle>
        <DialogDescription className="ca-sr-only">{description}</DialogDescription>
        <Command shouldFilter={shouldFilter} loop={loop}>
          {children}
        </Command>
      </DialogContent>
    </Dialog>
  );
}

export const CommandInput = forwardRef(function CommandInput({ className = '', ...props }, ref) {
  return (
    <div className="ca-cmdk-input-wrap">
      <svg
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="ca-cmdk-search-icon"
        aria-hidden="true"
      >
        <circle cx="11" cy="11" r="8" />
        <line x1="21" y1="21" x2="16.65" y2="16.65" />
      </svg>
      <CommandPrimitive.Input
        ref={ref}
        className={`ca-cmdk-input ${className}`.trim()}
        {...props}
      />
      <kbd className="ca-cmdk-esc-hint">ESC</kbd>
    </div>
  );
});

export const CommandList = forwardRef(function CommandList({ className = '', ...props }, ref) {
  return (
    <CommandPrimitive.List ref={ref} className={`ca-cmdk-list ${className}`.trim()} {...props} />
  );
});

export const CommandEmpty = forwardRef(function CommandEmpty({ className = '', ...props }, ref) {
  return (
    <CommandPrimitive.Empty ref={ref} className={`ca-cmdk-empty ${className}`.trim()} {...props} />
  );
});

export const CommandGroup = forwardRef(function CommandGroup({ className = '', ...props }, ref) {
  return (
    <CommandPrimitive.Group ref={ref} className={`ca-cmdk-group ${className}`.trim()} {...props} />
  );
});

export const CommandSeparator = forwardRef(function CommandSeparator(
  { className = '', ...props },
  ref
) {
  return (
    <CommandPrimitive.Separator
      ref={ref}
      className={`ca-cmdk-separator ${className}`.trim()}
      {...props}
    />
  );
});

export const CommandItem = forwardRef(function CommandItem({ className = '', ...props }, ref) {
  return (
    <CommandPrimitive.Item ref={ref} className={`ca-cmdk-item ${className}`.trim()} {...props} />
  );
});

export function CommandShortcut({ className = '', ...props }) {
  return <span className={`ca-cmdk-shortcut ${className}`.trim()} {...props} />;
}
