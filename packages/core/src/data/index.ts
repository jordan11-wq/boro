import { createMockDataClient, type MockDataClientOptions } from './mock/client';
import {
  createSupabaseDataClient,
  resolveSupabaseCredentials,
  type SupabaseDataClientOptions,
} from './supabase/client';
import type { BoroDataClient, DataSourceMode } from './types';

export { createMockDataClient, type MockDataClientOptions } from './mock/client';
export { createInitialMockDatabase, type MockDatabaseState } from './mock/seed';
export {
  createSupabaseBrowserClient,
  createSupabaseDataClient,
  resolveSupabaseCredentials,
  type BoroSupabaseDataClient,
  type SupabaseDataClientOptions,
} from './supabase/client';
export {
  subscribeToAdminRealtime,
  subscribeToClientRealtime,
  subscribeToDriverOffersRealtime,
  subscribeToOrderRealtime,
  type RealtimeUnsubscribe,
} from '../realtime';
export type { Database, Json } from '../types/database';
export type {
  AdminApi,
  AdminNotificationKind,
  AdminNotificationRecord,
  AuthApi,
  AuthSession,
  BoroDataClient,
  CreateOrderInput,
  CreateReportInput,
  CreateSavedAddressInput,
  DataSourceMode,
  DriverOnboardingInput,
  DriverRecord,
  DriversApi,
  GeoPoint,
  OfferRecord,
  OfferState,
  OrderEventRecord,
  OrderMessageRecord,
  OrderRecord,
  OrdersApi,
  OrderStopRecord,
  Payer,
  PaymentMethod,
  ProfileRecord,
  ReportRecord,
  ReportStatus,
  SavedAddressRecord,
  WalletApi,
  WalletMovementRecord,
  WalletSummary,
} from './types';

export function resolveDataSourceMode(raw?: string): DataSourceMode {
  if (raw === 'supabase') return 'supabase';
  if (raw === 'mock') return 'mock';
  // Bascule automatique sur Supabase dès que les identifiants sont présents dans l'environnement
  return resolveSupabaseCredentials() ? 'supabase' : 'mock';
}

export function createBoroDataClient(
  mode: DataSourceMode = 'mock',
  mockOptions?: MockDataClientOptions,
  supabaseOptions?: SupabaseDataClientOptions,
): BoroDataClient {
  if (mode === 'supabase') {
    // Fail-closed : si le mode Supabase est exigé, ne jamais basculer silencieusement sur mock
    return createSupabaseDataClient(supabaseOptions);
  }
  return createMockDataClient(mockOptions);
}
