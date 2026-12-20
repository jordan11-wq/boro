'use client';

import {
  createBoroDataClient,
  resolveDataSourceMode,
  type BoroDataClient,
} from '@boro/core/data';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { ToastProvider } from './ToastProvider';

const ClientDataContext = createContext<BoroDataClient | null>(null);
const REALTIME_CHANNEL_NAME = 'boro_realtime_v1';

export function ClientProviders({ children }: { children: ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 0,
            gcTime: 5 * 60_000,
            retry: 1,
            refetchOnWindowFocus: true,
            refetchOnReconnect: true,
          },
        },
      }),
  );

  // Latence 0 ms en mode local : réponses et transitions instantanées
  const dataClient = useMemo(() => {
    const mode = resolveDataSourceMode(process.env.NEXT_PUBLIC_DATA_SOURCE);
    return createBoroDataClient(mode, {
      latencyRangeMs: [0, 0],
    });
  }, []);

  // Synchronisation temps réel non-stop (même onglet + multi-onglets + reconnexion réseau)
  useEffect(() => {
    const syncAll = () => {
      void queryClient.invalidateQueries({ refetchType: 'active' });
    };

    const onStorage = (ev: StorageEvent) => {
      if (!ev.key || ev.key.startsWith('boro_')) {
        syncAll();
      }
    };

    const onLocalRealtime = () => syncAll();
    const onOnline = () => syncAll();

    window.addEventListener('storage', onStorage);
    window.addEventListener('boro:realtime', onLocalRealtime);
    window.addEventListener('online', onOnline);

    let channel: BroadcastChannel | null = null;
    try {
      if (typeof BroadcastChannel !== 'undefined') {
        channel = new BroadcastChannel(REALTIME_CHANNEL_NAME);
        channel.onmessage = () => syncAll();
      }
    } catch {
      channel = null;
    }

    let unsubscribeSupabase: (() => void) | null = null;
    if (
      dataClient.mode === 'supabase' &&
      'subscribeRealtime' in dataClient &&
      typeof dataClient.subscribeRealtime === 'function'
    ) {
      unsubscribeSupabase = (
        dataClient as BoroDataClient & {
          subscribeRealtime: (cb: () => void) => () => void;
        }
      ).subscribeRealtime(() => syncAll());
    }

    return () => {
      window.removeEventListener('storage', onStorage);
      window.removeEventListener('boro:realtime', onLocalRealtime);
      window.removeEventListener('online', onOnline);
      channel?.close();
      unsubscribeSupabase?.();
    };
  }, [queryClient, dataClient]);

  return (
    <ClientDataContext.Provider value={dataClient}>
      <QueryClientProvider client={queryClient}>
        <ToastProvider>{children}</ToastProvider>
      </QueryClientProvider>
    </ClientDataContext.Provider>
  );
}

export function useClientData(): BoroDataClient {
  const ctx = useContext(ClientDataContext);
  if (!ctx) {
    return createBoroDataClient('mock', { latencyRangeMs: [0, 0] });
  }
  return ctx;
}
