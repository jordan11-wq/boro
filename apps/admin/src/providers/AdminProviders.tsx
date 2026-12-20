'use client';

import {
  createBoroDataClient,
  resolveDataSourceMode,
  type BoroDataClient,
} from '@boro/core/data';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';

const AdminDataContext = createContext<BoroDataClient | null>(null);

export function AdminProviders({ children }: { children: ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 8_000,
            retry: 1,
          },
        },
      }),
  );

  const dataClient = useMemo(() => {
    const mode = resolveDataSourceMode(process.env.NEXT_PUBLIC_DATA_SOURCE);
    const isTestEnv = typeof process !== 'undefined' && process.env.NODE_ENV === 'test';
    return createBoroDataClient(mode, {
      latencyRangeMs: isTestEnv ? [0, 0] : [180, 380],
    });
  }, []);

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
