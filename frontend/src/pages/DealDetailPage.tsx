import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useParams } from 'react-router-dom';
import { useAuth } from '@/features/auth/AuthProvider';
import { api } from '@/lib/apiClient';
import { subscribeToTable } from '@/lib/realtime';
import { ALL_DEAL_STAGES } from '@/lib/types';
import { formatDate, formatStage } from '@/lib/utils';
import { useToast } from '@/components/ui/toast';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Label, Textarea } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

export function DealDetailPage() {
  const { dealId = '' } = useParams();
  const { profile } = useAuth();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [note, setNote] = useState('');
  const [ownerId, setOwnerId] = useState('');
  const [pendingStage, setPendingStage] = useState<string | null>(null);
  const [lostReason, setLostReason] = useState('');

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['deal', dealId],
    queryFn: () => api.get(`/api/deals/${dealId}`),
    enabled: !!dealId,
  });

  const { data: teamData } = useQuery({
    queryKey: ['team'],
    queryFn: () => api.get<{ team: Array<{ id: string; full_name: string }> }>('/api/conversations/team/members'),
    enabled: profile?.role !== 'client',
  });

  useEffect(() => {
    if (!dealId) return;
    const cleanupNotes = subscribeToTable(
      'deal_notes',
      queryClient,
      [['deal', dealId]],
      `deal_id=eq.${dealId}`,
    );
    const cleanupHistory = subscribeToTable(
      'deal_stage_history',
      queryClient,
      [['deal', dealId]],
      `deal_id=eq.${dealId}`,
    );
    return () => {
      cleanupNotes();
      cleanupHistory();
    };
  }, [dealId, queryClient]);

  const updateStage = useMutation({
    mutationFn: (stage: string) =>
      api.patch(`/api/deals/${dealId}/stage`, {
        stage,
        lostReason: stage === 'lost' ? lostReason : undefined,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['deal', dealId] });
      queryClient.invalidateQueries({ queryKey: ['deals'] });
      setPendingStage(null);
      setLostReason('');
      toast('Deal stage updated');
    },
    onError: (err) => toast((err as Error).message, 'error'),
  });

  const updateOwner = useMutation({
    mutationFn: () => api.patch(`/api/deals/${dealId}/owner`, { ownerId: ownerId || null }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['deal', dealId] });
      toast('Deal owner updated');
    },
    onError: (err) => toast((err as Error).message, 'error'),
  });

  const addNote = useMutation({
    mutationFn: () => api.post(`/api/deals/${dealId}/notes`, { body: note }),
    onSuccess: () => {
      setNote('');
      queryClient.invalidateQueries({ queryKey: ['deal', dealId] });
      toast('Note added');
    },
    onError: (err) => toast((err as Error).message, 'error'),
  });

  if (isLoading) return <p>Loading deal...</p>;
  if (isError) return <p className="text-[var(--color-destructive)]">{(error as Error).message}</p>;
  if (!data) return <p>Deal not found.</p>;

  const { deal, notes, stageHistory } = data as {
    deal: any;
    notes: Array<any>;
    stageHistory: Array<any>;
  };

  function handleStageSelect(stage: string) {
    if (stage === deal.stage) return;
    if (stage === 'lost') {
      setPendingStage(stage);
      setLostReason(deal.lost_reason ?? '');
      return;
    }
    updateStage.mutate(stage);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-2xl font-semibold">{deal.title}</h2>
          <p className="text-sm text-[var(--color-muted-foreground)]">
            Client: {deal.client?.full_name} · Owner: {deal.owner?.full_name ?? 'Unassigned'} · Value:{' '}
            {deal.value_currency} {deal.value_amount ?? '-'}
          </p>
          <p className="text-sm text-[var(--color-muted-foreground)]">Intake: {deal.expected_intake ?? '-'}</p>
          {deal.lost_reason && (
            <p className="text-sm text-[var(--color-muted-foreground)]">Lost reason: {deal.lost_reason}</p>
          )}
        </div>
        <Badge>{formatStage(deal.stage)}</Badge>
      </div>

      {profile?.role !== 'client' && (
        <Card>
          <CardHeader>
            <CardTitle>Update stage</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-3">
            <Select value={deal.stage} onValueChange={handleStageSelect}>
              <SelectTrigger className="w-[240px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {ALL_DEAL_STAGES.map((stage) => (
                  <SelectItem key={stage} value={stage}>
                    {formatStage(stage)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {pendingStage === 'lost' && (
              <div className="flex w-full flex-wrap items-end gap-3">
                <div className="min-w-[280px] flex-1 space-y-2">
                  <Label>Lost reason</Label>
                  <Textarea
                    placeholder="Why was this deal lost?"
                    value={lostReason}
                    onChange={(e) => setLostReason(e.target.value)}
                  />
                </div>
                <Button onClick={() => updateStage.mutate('lost')}>Confirm lost</Button>
                <Button variant="outline" onClick={() => setPendingStage(null)}>
                  Cancel
                </Button>
              </div>
            )}

            {profile?.role === 'manager' && (
              <>
                <Select value={ownerId} onValueChange={setOwnerId}>
                  <SelectTrigger className="w-[220px]">
                    <SelectValue placeholder="Reassign owner" />
                  </SelectTrigger>
                  <SelectContent>
                    {(teamData?.team ?? []).map((member) => (
                      <SelectItem key={member.id} value={member.id}>
                        {member.full_name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button variant="outline" onClick={() => updateOwner.mutate()} disabled={!ownerId}>
                  Reassign owner
                </Button>
              </>
            )}
          </CardContent>
        </Card>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Notes</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {notes.length === 0 && (
              <p className="text-sm text-[var(--color-muted-foreground)]">No notes yet.</p>
            )}
            {notes.map((entry) => (
              <div key={entry.id} className="rounded-md border p-3 text-sm">
                <p>{entry.body}</p>
                <p className="mt-1 text-[var(--color-muted-foreground)]">
                  {entry.author?.full_name} · {formatDate(entry.created_at)}
                </p>
              </div>
            ))}
            {profile?.role !== 'client' && (
              <div className="flex gap-2">
                <Textarea value={note} onChange={(e) => setNote(e.target.value)} placeholder="Add note..." />
                <Button onClick={() => addNote.mutate()} disabled={!note}>
                  Add
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Stage History</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {stageHistory.length === 0 && (
              <p className="text-sm text-[var(--color-muted-foreground)]">No stage changes yet.</p>
            )}
            {stageHistory.map((entry) => (
              <div key={entry.id} className="rounded-md border p-3 text-sm">
                <p>
                  {formatStage(entry.from_stage ?? 'none')} → {formatStage(entry.to_stage)}
                </p>
                <p className="mt-1 text-[var(--color-muted-foreground)]">
                  {entry.changer?.full_name} · {formatDate(entry.created_at)}
                </p>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
