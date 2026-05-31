import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { api } from '@/lib/apiClient';
import { PageHeader } from '@/components/layout/PageHeader';
import { formatStage } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input, Label } from '@/components/ui/input';

interface ClientRow {
  id: string;
  full_name: string;
  email: string;
  target_country: string | null;
  deals?: Array<{ id: string; title: string; stage: string }>;
}

export function ClientsPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    country: '',
    targetCountry: '',
  });

  const { data, isLoading } = useQuery({
    queryKey: ['clients', search],
    queryFn: () => api.get<{ clients: ClientRow[] }>(`/api/clients${search ? `?q=${encodeURIComponent(search)}` : ''}`),
  });

  const createMutation = useMutation({
    mutationFn: () => api.post('/api/clients', form),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['clients'] });
      setShowForm(false);
      setForm({ fullName: '', email: '', phone: '', country: '', targetCountry: '' });
    },
  });

  return (
    <div className="space-y-8">
      <PageHeader title="Clients" description="Manage student leads and track their enrollment journey.">
        <Button onClick={() => setShowForm((value) => !value)} className="gap-2">
          <Plus className="h-4 w-4" />
          New Client
        </Button>
      </PageHeader>

      <Input
        placeholder="Search clients..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        className="max-w-md"
      />

      {showForm && (
        <Card>
          <CardHeader>
            <CardTitle>Create client</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-2">
            {(['fullName', 'email', 'phone', 'country', 'targetCountry'] as const).map((field) => (
              <div key={field} className="space-y-2">
                <Label>{field}</Label>
                <Input
                  value={form[field === 'fullName' ? 'fullName' : field === 'targetCountry' ? 'targetCountry' : field]}
                  onChange={(e) => setForm({ ...form, [field]: e.target.value })}
                />
              </div>
            ))}
            <div className="md:col-span-2">
              <Button onClick={() => createMutation.mutate()} disabled={createMutation.isPending}>
                Save client
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardContent className="p-0">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[var(--color-border)] bg-[var(--color-muted)]/50">
                <th className="px-5 py-3.5 text-xs font-semibold uppercase tracking-wide text-[var(--color-muted-foreground)]">Name</th>
                <th className="px-5 py-3.5 text-xs font-semibold uppercase tracking-wide text-[var(--color-muted-foreground)]">Email</th>
                <th className="px-5 py-3.5 text-xs font-semibold uppercase tracking-wide text-[var(--color-muted-foreground)]">Target</th>
                <th className="px-5 py-3.5 text-xs font-semibold uppercase tracking-wide text-[var(--color-muted-foreground)]">Active deal</th>
              </tr>
            </thead>
            <tbody>
              {isLoading && (
                <tr>
                  <td className="px-4 py-6" colSpan={4}>
                    Loading...
                  </td>
                </tr>
              )}
              {(data?.clients ?? []).map((client) => {
                const activeDeal = client.deals?.find((deal) => deal.stage !== 'won' && deal.stage !== 'lost');
                return (
                  <tr key={client.id} className="table-row-hover border-b border-[var(--color-border)]/60 last:border-0">
                    <td className="px-5 py-4">
                      <Link className="font-medium text-[var(--color-primary)] hover:text-[var(--color-gold)]" to={`/clients/${client.id}`}>
                        {client.full_name}
                      </Link>
                    </td>
                    <td className="px-5 py-4">{client.email}</td>
                    <td className="px-5 py-4">{client.target_country ?? '—'}</td>
                    <td className="px-5 py-4 text-[var(--color-muted-foreground)]">
                      {activeDeal ? `${activeDeal.title} (${formatStage(activeDeal.stage)})` : 'No active deal'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  );
}
