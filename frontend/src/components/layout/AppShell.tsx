import { Link, useLocation } from 'react-router-dom';
import { LayoutDashboard, LogOut, MessageSquare, UserCircle, Users, Workflow } from 'lucide-react';
import { useAuth } from '@/features/auth/AuthProvider';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

const teamLinks = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/clients', label: 'Clients', icon: Users },
  { to: '/conversations', label: 'Conversations', icon: MessageSquare },
  { to: '/pipeline', label: 'Pipeline', icon: Workflow },
];

const clientLinks = [
  { to: '/my', label: 'My Profile', icon: UserCircle },
  { to: '/conversations', label: 'Conversations', icon: MessageSquare },
];

function isActive(pathname: string, to: string) {
  if (to === '/') return pathname === '/';
  return pathname === to || pathname.startsWith(`${to}/`);
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const { profile, signOut } = useAuth();
  const location = useLocation();
  const links = profile?.role === 'client' ? clientLinks : teamLinks;

  return (
    <div className="flex min-h-screen">
      <aside className="flex w-64 shrink-0 flex-col bg-[var(--color-sidebar)] text-[var(--color-sidebar-foreground)]">
        <div className="border-b border-white/10 px-6 py-7">
          <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[var(--color-sidebar-muted)]">
            SINC Education
          </p>
          <h1 className="font-display mt-1 text-2xl font-semibold tracking-tight text-white">Student CRM</h1>
        </div>

        <nav className="flex flex-1 flex-col gap-1 px-3 py-5">
          {links.map((link) => {
            const Icon = link.icon;
            const active = isActive(location.pathname, link.to);
            return (
              <Link
                key={link.to}
                to={link.to}
                className={cn(
                  'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all',
                  active
                    ? 'bg-white/12 text-white shadow-sm'
                    : 'text-[var(--color-sidebar-muted)] hover:bg-white/6 hover:text-white',
                )}
              >
                <Icon className={cn('h-4 w-4', active && 'text-[var(--color-gold-soft)]')} strokeWidth={1.75} />
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-white/10 p-4">
          <div className="rounded-lg bg-white/5 px-3 py-3">
            <p className="truncate text-sm font-medium text-white">{profile?.full_name}</p>
            <p className="mt-0.5 text-xs capitalize text-[var(--color-sidebar-muted)]">{profile?.role}</p>
          </div>
          <Button
            variant="ghost"
            size="sm"
            className="mt-3 w-full justify-start gap-2 text-[var(--color-sidebar-muted)] hover:bg-white/8 hover:text-white"
            onClick={() => signOut()}
          >
            <LogOut className="h-4 w-4" />
            Sign out
          </Button>
        </div>
      </aside>

      <div className="surface-pattern flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-10 border-b border-[var(--color-border)]/80 bg-[var(--color-card)]/85 px-8 py-4 backdrop-blur-md">
          <p className="text-xs font-medium uppercase tracking-wider text-[var(--color-muted-foreground)]">
            {profile?.role === 'client' ? 'Student portal' : 'Sales workspace'}
          </p>
        </header>
        <main className="flex-1 px-8 py-8">{children}</main>
      </div>
    </div>
  );
}
