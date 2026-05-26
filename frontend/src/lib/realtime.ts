import type { QueryClient } from '@tanstack/react-query';
import { supabase } from './supabaseClient';

export function subscribeToTable(
  table: string,
  queryClient: QueryClient,
  queryKeys: string[][],
  filter?: string,
) {
  const channel = supabase
    .channel(`${table}-changes`)
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table, filter },
      () => {
        for (const key of queryKeys) {
          queryClient.invalidateQueries({ queryKey: key });
        }
      },
    )
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}
