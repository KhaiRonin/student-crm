import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '@/features/auth/AuthProvider';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

const teamLinks = [
  { to: '/', label: 'Dashboard' },
  { to: '/clients', label: 'Clients' },
  { to: '/conversations', label: 'Conversations' },
  { to: '/pipeline', label: 'Pipeline' },
];

const clientLinks = [
  { to: '/my', label: 'My Profile' },
  { to: '/conversations', label: 'Conversations' },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const { profile, signOut } = useAuth();
  const location = useLocation();
  const links = profile?.role === 'client' ? clientLinks : teamLinks;

  return (
    <div className="min-h-screen bg-[var(--color-background)]">
      <header className="border-b bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <div>
            <p className="text-xs uppercase tracking-wide text-[var(--color-muted-foreground)]">SINC Sales CRM</p>
            <h1 className="text-lg font-semibold">Student CRM</h1>
          </div>
          <div className="flex items-center gap-4">
            <span className="text-sm text-[var(--color-muted-foreground)]">
              {profile?.full_name} · {profile?.role}
            </span>
            <Button variant="outline" size="sm" onClick={() => signOut()}>
              Sign out
            </Button>
          </div>
        </div>
        <nav className="mx-auto flex max-w-7xl gap-2 px-6 pb-3">
          {links.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              className={cn(
                'rounded-md px-3 py-2 text-sm font-medium hover:bg-[var(--color-accent)]',
                location.pathname === link.to && 'bg-[var(--color-accent)] text-[var(--color-accent-foreground)]',
              )}
            >
              {link.label}
            </Link>
          ))}
        </nav>
      </header>
      <main className="mx-auto max-w-7xl px-6 py-6">{children}</main>
    </div>
  );
}
