'use client';
import { forwardRef } from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva } from 'class-variance-authority';
import { cn } from '@/lib/utils.js';

export const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-[var(--radius-sm)] text-[13px] font-medium transition-colors duration-fast no-underline hover:no-underline focus-visible:no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg-canvas)] disabled:pointer-events-none disabled:opacity-50 cursor-pointer shrink-0 select-none',
  {
    variants: {
      variant: {
        default:
          'bg-[var(--accent-primary)] text-[var(--accent-foreground)] font-semibold hover:brightness-105 active:scale-[0.98]',
        outline:
          'border border-[var(--border-section)] bg-[var(--bg-surface)] text-white hover:bg-[var(--bg-hover)] hover:text-white active:scale-[0.98]',
        secondary:
          'border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-white hover:bg-[var(--bg-hover)] hover:border-[var(--border-section)] active:scale-[0.98]',
        ghost:
          'bg-transparent text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-white',
      },
      size: {
        default: 'h-9 px-4 py-2',
        sm: 'h-8 px-3 text-[12.5px]',
        lg: 'h-10 px-6 text-[14px]',
        icon: 'h-9 w-9 p-0',
        touch: 'min-h-[44px] min-w-[44px] px-3.5 py-2',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  }
);

export const Button = forwardRef(function Button(
  { className, variant, size, asChild = false, ...props },
  ref
) {
  const Comp = asChild ? Slot : 'button';
  return <Comp ref={ref} className={cn(buttonVariants({ variant, size, className }))} {...props} />;
});

export default Button;
