import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from '@/features/auth/AuthProvider';
import { ProtectedRoute } from '@/features/auth/ProtectedRoute';
import { ClientDetailPage } from '@/pages/ClientDetailPage';
import { ClientHomePage } from '@/pages/ClientHomePage';
import { ClientsPage } from '@/pages/ClientsPage';
import { ConversationsPage } from '@/pages/ConversationsPage';
import { DashboardPage } from '@/pages/DashboardPage';
import { DealDetailPage } from '@/pages/DealDetailPage';
import { LoginPage } from '@/pages/LoginPage';
import { PipelinePage } from '@/pages/PipelinePage';

function HomeRedirect() {
  const { profile, profileLoading } = useAuth();

  if (profileLoading) {
    return <div className="py-10 text-center text-sm text-[var(--color-muted-foreground)]">Loading...</div>;
  }

  if (profile?.role === 'client') return <Navigate to="/my" replace />;
  return <DashboardPage />;
}

function TeamOnly({ children }: { children: React.ReactNode }) {
  const { profile } = useAuth();
  if (profile?.role === 'client') return <Navigate to="/my" replace />;
  return <>{children}</>;
}

export function AppRouter() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route element={<ProtectedRoute />}>
        <Route path="/" element={<HomeRedirect />} />
        <Route path="/my" element={<ClientHomePage />} />
        <Route
          path="/clients"
          element={
            <TeamOnly>
              <ClientsPage />
            </TeamOnly>
          }
        />
        <Route
          path="/clients/:clientId"
          element={
            <TeamOnly>
              <ClientDetailPage />
            </TeamOnly>
          }
        />
        <Route path="/conversations" element={<ConversationsPage />} />
        <Route path="/conversations/:threadId" element={<ConversationsPage />} />
        <Route
          path="/pipeline"
          element={
            <TeamOnly>
              <PipelinePage />
            </TeamOnly>
          }
        />
        <Route path="/deals/:dealId" element={<DealDetailPage />} />
      </Route>
    </Routes>
  );
}
