import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '@/features/auth/AuthProvider';
import { AppShell } from '@/components/layout/AppShell';
import { LoadingScreen } from '@/components/ui/loading';

export function ProtectedRoute({ roles }: { roles?: Array<'client' | 'sales' | 'manager'> }) {
  const { session, profile, loading, profileLoading } = useAuth();

  if (loading || (session && profileLoading)) {
    return <LoadingScreen />;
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
