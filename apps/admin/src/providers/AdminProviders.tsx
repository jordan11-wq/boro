'use client';

import {
  createBoroDataClient,
  resolveDataSourceMode,
  resolveSupabaseCredentials,
  type BoroDataClient,
  type Database,
  type SupabaseDataClientOptions,
} from '@boro/core/data';
import { createBrowserClient } from '@supabase/ssr';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

const AdminDataContext = createContext<BoroDataClient | null>(null);

export function AdminProviders({ children }: { children: ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 4_000,
            retry: 1,
            refetchOnWindowFocus: true,
          },
        },
      }),
  );

  const dataClient = useMemo(() => {
    const mode = resolveDataSourceMode(process.env.NEXT_PUBLIC_DATA_SOURCE);
    const isTestEnv = typeof process !== 'undefined' && process.env.NODE_ENV === 'test';
    if (mode === 'supabase') {
      const creds = resolveSupabaseCredentials();
      if (creds) {
        // Utiliser @supabase/ssr afin de synchroniser la session dans les cookies lus par src/middleware.ts
        const ssrClient = createBrowserClient<Database>(creds.url, creds.anonKey);
        return createBoroDataClient('supabase', undefined, {
          client: ssrClient as unknown as SupabaseDataClientOptions['client'],
        });
      }
    }
    return createBoroDataClient(mode, {
      latencyRangeMs: isTestEnv ? [0, 0] : [180, 380],
    });
  }, []);

  // Synchronisation temps réel Admin (nouvelles inscriptions +225, dossiers livreurs, commandes)
  useEffect(() => {
    if (!dataClient.subscribeAdminRealtime) return;
    return dataClient.subscribeAdminRealtime(() => {
      void queryClient.invalidateQueries({ queryKey: ['admin-notifications'] });
      void queryClient.invalidateQueries({ queryKey: ['admin-clients'] });
      void queryClient.invalidateQueries({ queryKey: ['admin-drivers'] });
      void queryClient.invalidateQueries({ queryKey: ['admin-orders'] });
      void queryClient.invalidateQueries({ queryKey: ['admin-reports'] });
    });
  }, [dataClient, queryClient]);

  return (
    <AdminDataContext.Provider value={dataClient}>
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    </AdminDataContext.Provider>
  );
}

export function useAdminData(): BoroDataClient {
  const ctx = useContext(AdminDataContext);
  if (!ctx) {
    return createBoroDataClient('mock', { latencyRangeMs: [0, 0] });
  }
  return ctx;
}
