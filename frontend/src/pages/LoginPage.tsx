import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { GraduationCap } from 'lucide-react';
import { useAuth } from '@/features/auth/AuthProvider';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input, Label } from '@/components/ui/input';
import { LoadingScreen } from '@/components/ui/loading';
import type { AppRole } from '@/lib/types';

export function LoginPage() {
  const { session, profile, loading, profileLoading, signIn, signUp } = useAuth();
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (loading || (session && profileLoading)) {
    return <LoadingScreen label="Preparing your workspace..." />;
  }

  if (session && profile) {
    return <Navigate to={profile.role === 'client' ? '/my' : '/'} replace />;
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      if (mode === 'login') {
        await signIn(email, password);
      } else {
        await signUp(email, password, fullName, 'client' as AppRole);
      }
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-screen">
      <div className="hidden flex-1 flex-col justify-between bg-[var(--color-sidebar)] px-12 py-14 text-[var(--color-sidebar-foreground)] lg:flex">
        <div>
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/10">
            <GraduationCap className="h-6 w-6 text-[var(--color-gold-soft)]" strokeWidth={1.5} />
          </div>
          <p className="mt-10 text-xs font-semibold uppercase tracking-[0.25em] text-[var(--color-sidebar-muted)]">
            SINC Education
          </p>
          <h1 className="font-display mt-4 max-w-md text-5xl font-semibold leading-tight text-white">
            Guiding students toward their future
          </h1>
          <p className="mt-6 max-w-sm text-base leading-relaxed text-[var(--color-sidebar-muted)]">
            A refined workspace for admissions teams and students — conversations, deals, and pipeline in one place.
          </p>
        </div>
        <p className="text-sm text-[var(--color-sidebar-muted)]">© SINC Student CRM</p>
      </div>

      <div className="surface-pattern flex flex-1 items-center justify-center p-6 sm:p-10">
        <Card className="w-full max-w-md border-0 shadow-none">
          <CardHeader className="border-0 pb-2 text-center sm:text-left">
            <CardTitle className="text-3xl">{mode === 'login' ? 'Welcome back' : 'Create account'}</CardTitle>
            <p className="mt-2 text-sm font-normal normal-case tracking-normal text-[var(--color-muted-foreground)]">
              {mode === 'login' ? 'Sign in to continue to your portal' : 'Register as a prospective student'}
            </p>
          </CardHeader>
          <CardContent>
            <form className="space-y-5" onSubmit={handleSubmit}>
              {mode === 'signup' && (
                <div className="space-y-2">
                  <Label htmlFor="fullName">Full name</Label>
                  <Input id="fullName" value={fullName} onChange={(e) => setFullName(e.target.value)} required />
                </div>
              )}
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="password">Password</Label>
                <Input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>
              {error && (
                <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-[var(--color-destructive)]">{error}</p>
              )}
              <Button className="w-full" size="lg" disabled={submitting}>
                {submitting ? 'Please wait...' : mode === 'login' ? 'Sign in' : 'Create account'}
              </Button>
            </form>
            <button
              type="button"
              className="mt-6 w-full text-center text-sm font-medium text-[var(--color-gold)] hover:underline"
              onClick={() => setMode(mode === 'login' ? 'signup' : 'login')}
            >
              {mode === 'login' ? 'Need an account? Sign up' : 'Already have an account? Sign in'}
            </button>
            <p className="mt-6 text-center text-xs leading-relaxed text-[var(--color-muted-foreground)]">
              Demo: client@demo.local · sales@demo.local · manager@demo.local — password Demo1234!
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
