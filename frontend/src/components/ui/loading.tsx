export function LoadingScreen({ label = 'Loading...' }: { label?: string }) {
  return (
    <div className="flex min-h-[40vh] flex-col items-center justify-center gap-4">
      <div className="h-10 w-10 animate-spin rounded-full border-2 border-[var(--color-gold-soft)] border-t-[var(--color-gold)]" />
      <p className="text-sm text-[var(--color-muted-foreground)]">{label}</p>
    </div>
  );
}
