import { cn } from '@/lib/utils';

export function Badge({
  className,
  variant = 'default',
  ...props
}: React.HTMLAttributes<HTMLSpanElement> & { variant?: 'default' | 'secondary' | 'outline' | 'gold' }) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide',
        variant === 'default' && 'bg-[var(--color-primary)] text-[var(--color-primary-foreground)]',
        variant === 'secondary' && 'bg-[var(--color-secondary)] text-[var(--color-secondary-foreground)]',
        variant === 'outline' && 'border border-[var(--color-border)] bg-[var(--color-card)] text-[var(--color-muted-foreground)]',
        variant === 'gold' && 'bg-[var(--color-gold-soft)] text-[var(--color-gold)]',
        className,
      )}
      {...props}
    />
  );
}
