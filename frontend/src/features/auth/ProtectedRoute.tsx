import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '@/features/auth/AuthProvider';
import { AppShell } from '@/components/layout/AppShell';

export function ProtectedRoute({ roles }: { roles?: Array<'client' | 'sales' | 'manager'> }) {
  const { session, profile, loading, profileLoading } = useAuth();

  if (loading || (session && profileLoading)) {
    return <div className="flex min-h-screen items-center justify-center">Loading...</div>;
  }

  if (!session || !profile) {
    return <Navigate to="/login" replace />;
  }

  if (roles && !roles.includes(profile.role)) {
    return <Navigate to={profile.role === 'client' ? '/my' : '/'} replace />;
  }

  return (
    <AppShell>
      <Outlet />
    </AppShell>
  );
}
