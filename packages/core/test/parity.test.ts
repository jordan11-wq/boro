import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { describe, expect, it } from 'vitest';

import {
  ACCOUNT_TYPES,
  DRIVER_STATUSES,
  ORDER_STATUSES,
  STAFF_PERMISSIONS,
  USER_ROLES,
  VEHICLE_TYPES,
  sanitizeInternalRedirect,
  type AccountType,
  type DriverStatus,
  type OrderStatus,
  type StaffPermission,
  type UserRole,
  type VehicleType,
} from '../src';
import { createBoroDataClient, type Database, type OfferState, type Payer, type PaymentMethod, type ReportStatus } from '../src/data';

// Vérifications de parité stricte à la compilation entre @boro/core et Database['public']['Enums']
type AssertEqual<A, B> = [A] extends [B] ? ([B] extends [A] ? true : never) : never;

const _orderStatusParity: AssertEqual<OrderStatus, Database['public']['Enums']['order_status']> = true;
const _userRoleParity: AssertEqual<UserRole, Database['public']['Enums']['user_role']> = true;
const _staffPermParity: AssertEqual<
  StaffPermission,
  Database['public']['Enums']['staff_permission']
> = true;
const _accountTypeParity: AssertEqual<AccountType, Database['public']['Enums']['account_type']> = true;
const _driverStatusParity: AssertEqual<DriverStatus, Database['public']['Enums']['driver_status']> = true;
const _vehicleTypeParity: AssertEqual<VehicleType, Database['public']['Enums']['vehicle_type']> = true;
const _offerStateParity: AssertEqual<OfferState, Database['public']['Enums']['offer_state']> = true;
const _paymentMethodParity: AssertEqual<
  PaymentMethod,
  Database['public']['Enums']['payment_method']
> = true;
const _payerParity: AssertEqual<Payer, Database['public']['Enums']['payer']> = true;
const _reportStatusParity: AssertEqual<ReportStatus, Database['public']['Enums']['report_status']> = true;

const ROOT_DIR = resolve(process.cwd(), '../..');
const MIGRATIONS_DIR = resolve(ROOT_DIR, 'backend/supabase/migrations');
const TESTS_DIR = resolve(ROOT_DIR, 'backend/supabase/tests');

describe('TS ↔ Supabase SQL schema, RLS & parity checks', () => {
  it('guarantees compile-time enum parity between @boro/core and Database types', () => {
    expect([
      _orderStatusParity,
      _userRoleParity,
      _staffPermParity,
      _accountTypeParity,
      _driverStatusParity,
      _vehicleTypeParity,
      _offerStateParity,
      _paymentMethodParity,
      _payerParity,
      _reportStatusParity,
    ]).toEqual(Array(10).fill(true));
  });

  it('has all 18 ordered SQL migrations, config.toml, seed.sql and pgTAP tests', () => {
    const expectedMigrations = [
      '0001_extensions.sql',
      '0002_enums.sql',
      '0003_profiles_drivers.sql',
      '0004_pricing_settings.sql',
      '0005_orders_stops_events.sql',
      '0006_offers_tracking.sql',
      '0007_wallets_ledger.sql',
      '0008_payments_payouts.sql',
      '0009_ratings_reports_addresses_devices.sql',
      '0010_rls.sql',
      '0011_functions_orders.sql',
      '0012_functions_dispatch.sql',
      '0013_functions_money.sql',
      '0014_storage.sql',
      '0015_cron.sql',
      '0016_realtime_publication.sql',
      '0017_security_rate_limits.sql',
      '0018_api_routes_payouts.sql',
    ];

    for (const file of expectedMigrations) {
      expect(existsSync(resolve(MIGRATIONS_DIR, file)), `Migration manquante : ${file}`).toBe(true);
    }

    expect(existsSync(resolve(ROOT_DIR, 'backend/supabase/config.toml'))).toBe(true);
    expect(existsSync(resolve(ROOT_DIR, 'backend/supabase/seed.sql'))).toBe(true);

    for (const testFile of [
      'rls_orders.sql',
      'state_machine.sql',
      'accept_offer.sql',
      'ledger.sql',
      'pricing_cases.sql',
      'transitions_parity.sql',
    ]) {
      expect(existsSync(resolve(TESTS_DIR, testFile)), `Test pgTAP manquant : ${testFile}`).toBe(
        true,
      );
    }
  });

  it('defines exact enum values in 0002_enums.sql matching @boro/core constants', () => {
    const enumsSql = readFileSync(resolve(MIGRATIONS_DIR, '0002_enums.sql'), 'utf8');

    for (const status of ORDER_STATUSES) {
      expect(enumsSql).toContain(`'${status}'`);
    }
    for (const role of USER_ROLES) {
      expect(enumsSql).toContain(`'${role}'`);
    }
    for (const perm of STAFF_PERMISSIONS) {
      expect(enumsSql).toContain(`'${perm}'`);
    }
    for (const acc of ACCOUNT_TYPES) {
      expect(enumsSql).toContain(`'${acc}'`);
    }
    for (const drv of DRIVER_STATUSES) {
      expect(enumsSql).toContain(`'${drv}'`);
    }
    for (const veh of VEHICLE_TYPES) {
      expect(enumsSql).toContain(`'${veh}'`);
    }
  });

  it('enables RLS on every single public table and fixes search_path on security definer functions', () => {
    const rlsSql = readFileSync(resolve(MIGRATIONS_DIR, '0010_rls.sql'), 'utf8');
    const tables = [
      'profiles',
      'drivers',
      'pricing',
      'app_settings',
      'order_transitions',
      'orders',
      'order_stops',
      'order_events',
      'order_messages',
      'offers',
      'order_tracking',
      'location_pings',
      'wallets',
      'transactions',
      'transaction_lines',
      'payments',
      'payouts',
      'ratings',
      'reports',
      'saved_addresses',
      'devices',
    ];

    for (const table of tables) {
      expect(rlsSql).toContain(`alter table public.${table} enable row level security;`);
    }

    for (const fnFile of [
      '0003_profiles_drivers.sql',
      '0010_rls.sql',
      '0011_functions_orders.sql',
      '0012_functions_dispatch.sql',
      '0013_functions_money.sql',
      '0017_security_rate_limits.sql',
      '0018_api_routes_payouts.sql',
    ]) {
      const content = readFileSync(resolve(MIGRATIONS_DIR, fnFile), 'utf8').replace(
        /--.*$/gm,
        '',
      );
      const secDefMatches = content.match(/security definer/gi) ?? [];
      const searchPathMatches = content.match(/set search_path\s*=/gi) ?? [];
      expect(searchPathMatches.length).toBeGreaterThanOrEqual(secDefMatches.length);
    }
  });

  it('enforces critical security audit invariants (view security_invoker, drivers RLS, PIN commit, CORS whitelist, Open Redirect & fail-closed)', () => {
    const ordersMigration = readFileSync(
      resolve(MIGRATIONS_DIR, '0005_orders_stops_events.sql'),
      'utf8',
    );
    expect(ordersMigration).toContain('with (security_invoker = true)');
    expect(ordersMigration).toContain('revoke all on public.assigned_driver_public from anon');

    const rlsSql = readFileSync(resolve(MIGRATIONS_DIR, '0010_rls.sql'), 'utf8');
    expect(rlsSql).toContain('create policy drivers_select_own_or_admin on public.drivers');
    expect(rlsSql).not.toContain('drivers_select_own_assigned_or_admin');

    const ordersFnSql = readFileSync(resolve(MIGRATIONS_DIR, '0011_functions_orders.sql'), 'utf8');
    expect(ordersFnSql).toContain('ST_Distance');
    expect(ordersFnSql).toContain('gen_random_bytes');

    const moneyFnSql = readFileSync(resolve(MIGRATIONS_DIR, '0013_functions_money.sql'), 'utf8');
    expect(moneyFnSql).toContain('returns jsonb');
    expect(moneyFnSql).toContain("'attempts', v_attempts");

    const sharedEdge = readFileSync(
      resolve(ROOT_DIR, 'backend/supabase/functions/_shared/supabase.ts'),
      'utf8',
    );
    expect(sharedEdge).not.toContain("'Access-Control-Allow-Origin': '*'");
    expect(sharedEdge).toContain('handlePreflightOrMethod');
    expect(existsSync(resolve(ROOT_DIR, 'backend/supabase/functions/_shared/cors.ts'))).toBe(false);

    // Toutes les 11 Edge Functions serveur existent et n'utilisent jamais de wildcard CORS
    const edgeFunctions = [
      'quote',
      'create-order',
      'offer-respond',
      'order-action',
      'verify-delivery',
      'upload-url',
      'admin-action',
      'payments-init',
      'payments-webhook',
      'payout-request',
      'notify',
    ];
    for (const fnName of edgeFunctions) {
      const fnPath = resolve(ROOT_DIR, `backend/supabase/functions/${fnName}/index.ts`);
      expect(existsSync(fnPath), `Edge Function manquante : ${fnName}`).toBe(true);
      const fnSrc = readFileSync(fnPath, 'utf8');
      expect(fnSrc).not.toContain("'Access-Control-Allow-Origin': '*'");
      expect(fnSrc).not.toContain('create_order_server');
    }

    const routesMigration = readFileSync(
      resolve(MIGRATIONS_DIR, '0018_api_routes_payouts.sql'),
      'utf8',
    );
    expect(routesMigration).toContain('alter table public.route_cache enable row level security;');
    expect(routesMigration).toContain('create_payout_request');
    expect(routesMigration).toContain('settle_cinetpay_payment');

    // Anti Open Redirect
    expect(sanitizeInternalRedirect('/accueil')).toBe('/accueil');
    expect(sanitizeInternalRedirect('/course?id=BR-1')).toBe('/course?id=BR-1');
    expect(sanitizeInternalRedirect('https://evil.com')).toBe('/accueil');
    expect(sanitizeInternalRedirect('//evil.com/phish')).toBe('/accueil');
    expect(sanitizeInternalRedirect('/\\evil.com')).toBe('/accueil');
    expect(sanitizeInternalRedirect('/ok\r\nLocation: evil')).toBe('/accueil');

    // Fail-closed : mode 'supabase' sans clés lève une erreur explicite (ne retombe pas en mock)
    expect(() => createBoroDataClient('supabase', undefined, { url: '', anonKey: '' })).toThrow();
  });
});
