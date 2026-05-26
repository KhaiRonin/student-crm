import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { api } from '@/lib/apiClient';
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
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-semibold">Clients</h2>
          <p className="text-sm text-[var(--color-muted-foreground)]">Manage student leads and client records.</p>
        </div>
        <Button onClick={() => setShowForm((value) => !value)}>New Client</Button>
      </div>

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
            <thead className="border-b bg-[var(--color-muted)]/40">
              <tr>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Target Country</th>
                <th className="px-4 py-3">Active Deal</th>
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
                  <tr key={client.id} className="border-b last:border-0">
                    <td className="px-4 py-3">
                      <Link className="font-medium text-[var(--color-primary)]" to={`/clients/${client.id}`}>
                        {client.full_name}
                      </Link>
                    </td>
                    <td className="px-4 py-3">{client.email}</td>
                    <td className="px-4 py-3">{client.target_country ?? '-'}</td>
                    <td className="px-4 py-3">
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
