import { forwardRef, type ButtonHTMLAttributes } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils/cn';

// Brand button (see docs/guia-diseno). Pill-shaped, three intents:
// primary (magenta CTA), secondary (outline), amber (create/highlight).
const buttonVariants = cva(
  'inline-flex items-center justify-center rounded-full font-sans font-semibold text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-magenta focus-visible:ring-offset-2 focus-visible:ring-offset-brand-ink disabled:pointer-events-none disabled:opacity-50',
  {
    variants: {
      variant: {
        primary: 'bg-brand-magenta text-white hover:bg-brand-magenta/90',
        secondary:
          'border border-brand-line bg-transparent text-brand-text hover:border-brand-magenta',
        amber: 'bg-brand-amber text-brand-ink hover:bg-brand-amber/90',
      },
      size: {
        default: 'px-7 py-3.5',
        sm: 'px-5 py-2.5',
      },
    },
    defaultVariants: {
      variant: 'primary',
      size: 'default',
    },
  },
);

export interface ButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, ...props }, ref) => (
    <button
      ref={ref}
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  ),
);

Button.displayName = 'Button';
