import { cn } from '@/lib/utils';

export function PageHeader({
  title,
  description,
  children,
  className,
}: {
  title: string;
  description?: string;
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('flex flex-wrap items-end justify-between gap-4', className)}>
      <div>
        <h2 className="font-display text-3xl font-semibold tracking-tight text-[var(--color-primary)]">{title}</h2>
        {description && (
          <p className="mt-1 max-w-2xl text-sm text-[var(--color-muted-foreground)]">{description}</p>
        )}
      </div>
      {children}
    </div>
  );
}
