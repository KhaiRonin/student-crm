import { Card, CardContent } from '@/components/ui/card';
import { cn } from '@/lib/utils';

export function StatCard({
  label,
  value,
  hint,
  className,
}: {
  label: string;
  value: number | string;
  hint?: string;
  className?: string;
}) {
  return (
    <Card className={cn('card-elevated overflow-hidden', className)}>
      <div className="h-1 bg-gradient-to-r from-[var(--color-primary)] via-[var(--color-gold)] to-transparent" />
      <CardContent className="p-6">
        <p className="text-xs font-semibold uppercase tracking-wider text-[var(--color-muted-foreground)]">{label}</p>
        <p className="stat-value mt-2">{value}</p>
        {hint && <p className="mt-2 text-xs text-[var(--color-muted-foreground)]">{hint}</p>}
      </CardContent>
    </Card>
  );
}
