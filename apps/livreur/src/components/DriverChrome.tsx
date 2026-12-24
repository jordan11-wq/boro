'use client';

import { formatFcfa, isTerminalOrderStatus } from '@boro/core';
import { Logo } from '@boro/ui';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  Banknote,
  Bell,
  Clock,
  FileCheck2,
  Home,
  LayoutDashboard,
  MapPin,
  Search,
  User,
  Wallet,
  Zap,
} from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState, type ReactNode } from 'react';

import { DriverAuthGate, useDriverSession } from '@/components/DriverAuthGate';
import { useDriverData } from '@/providers/DriverProviders';
import { useDriverStore } from '@/stores/useDriverStore';

export type DriverNavKey =
  | 'dashboard'
  | 'proches'
  | 'course'
  | 'gains'
  | 'encaissements'
  | 'dossier'
  | 'historique'
  | 'profil';

const MOBILE_TABS: ReadonlyArray<{
  key: 'dashboard' | 'gains' | 'historique' | 'profil';
  label: string;
  href: string;
  icon: typeof Home;
}> = [
  { key: 'dashboard', label: 'Accueil', href: '/', icon: Home },
  { key: 'gains', label: 'Gains', href: '/gains', icon: Wallet },
  { key: 'historique', label: 'Courses', href: '/historique', icon: Clock },
  { key: 'profil', label: 'Profil', href: '/profil', icon: User },
];

export interface DriverWebShellProps {
  active?: DriverNavKey;
  pageTitle?: string;
  pageSubtitle?: string;
  rightAction?: ReactNode;
  requireAuth?: boolean;
  children: ReactNode;
}

/**
 * Gabarit Cockpit Web Livreur :
 * - Desktop : sidebar carbone (#0E0E10) + barre supérieure wallet + espace de travail large
 * - Mobile  : barre compacte + navigation tactile inférieure
 */
export function DriverWebShell({
  active = 'dashboard',
  pageTitle,
  pageSubtitle,
  rightAction,
  requireAuth = true,
  children,
}: DriverWebShellProps) {
  const data = useDriverData();
  const queryClient = useQueryClient();
  const { data: session } = useDriverSession();
  const { activeDriverId, setActiveDriverId } = useDriverStore();
  const [toggleError, setToggleError] = useState<string | null>(null);

  const effectiveDriverId = session?.user.id ?? activeDriverId;

  useEffect(() => {
    if (session?.user.id && session.user.id !== activeDriverId) {
      setActiveDriverId(session.user.id);
    }
  }, [session?.user.id, activeDriverId, setActiveDriverId]);

  const { data: driver } = useQuery({
    queryKey: ['driver', effectiveDriverId],
    queryFn: () => data.drivers.getDriver(effectiveDriverId),
    enabled: Boolean(effectiveDriverId),
  });

  const { data: wallet } = useQuery({
    queryKey: ['wallet', effectiveDriverId],
    queryFn: () => data.wallet.getWallet(effectiveDriverId),
    enabled: Boolean(effectiveDriverId),
  });

  const { data: pendingOffers = [] } = useQuery({
    queryKey: ['driver-offers', effectiveDriverId],
    queryFn: () => data.drivers.listPendingOffers(effectiveDriverId),
    enabled: Boolean(effectiveDriverId),
  });

  const { data: driverOrders = [] } = useQuery({
    queryKey: ['driver-orders', effectiveDriverId],
    queryFn: () => data.orders.listOrders({ driverId: effectiveDriverId }),
    enabled: Boolean(effectiveDriverId),
  });

  const activeOrder = driverOrders.find((o) => !isTerminalOrderStatus(o.status));
  const firstOffer = pendingOffers[0];

  const toggleOnlineMutation = useMutation({
    mutationFn: (next: boolean) => data.drivers.setOnline(effectiveDriverId, next),
    onSuccess: () => {
      setToggleError(null);
      void queryClient.invalidateQueries({ queryKey: ['driver', effectiveDriverId] });
      void queryClient.invalidateQueries({ queryKey: ['driver-offers', effectiveDriverId] });
      void queryClient.invalidateQueries({ queryKey: ['admin-drivers'] });
    },
    onError: (err) => {
      setToggleError(err instanceof Error ? err.message : 'Action refusée.');
    },
  });

  const isOnline = driver?.isOnline ?? false;
  const driverName = driver?.fullName ?? session?.user.fullName ?? 'Mon compte';
  const driverInitials =
    driverName
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() ?? '')
      .join('') || 'BL';

  const sidebarNav: ReadonlyArray<{
    key: DriverNavKey;
    label: string;
    href: string;
    icon: typeof LayoutDashboard;
    badge?: number;
  }> = [
    { key: 'dashboard', label: 'Tableau de bord', href: '/', icon: LayoutDashboard },
    {
      key: 'proches',
      label: 'Courses proches',
      href: firstOffer ? `/proposition?id=${firstOffer.id}` : '/proposition',
      icon: MapPin,
      badge: pendingOffers.length || undefined,
    },
    {
      key: 'course',
      label: 'Course active',
      href: activeOrder ? `/course?id=${activeOrder.publicRef}` : '/historique',
      icon: Zap,
    },
    { key: 'gains', label: 'Mes gains', href: '/gains', icon: Wallet },
    { key: 'encaissements', label: 'Encaissements', href: '/encaissements', icon: Banknote },
    {
      key: 'dossier',
      label: 'Mon dossier',
      href: driver && driver.status !== 'valide' ? '/attente' : '/inscription?etape=1',
      icon: FileCheck2,
    },
    { key: 'historique', label: 'Historique', href: '/historique', icon: Clock },
  ];

  return (
    <DriverAuthGate requireAuth={requireAuth}>
      <div className="flex min-h-screen w-full bg-surface-muted text-ink-950">
      {/* Sidebar carbone sombre (Desktop >= 1024px) */}
      <aside className="hidden w-64 shrink-0 flex-col justify-between bg-ink-950 p-5 text-white lg:flex">
        <div className="space-y-8">
          <Link href="/" className="block space-y-1">
            <Logo size="md" subtitle="Livreur" inverted />
            <p className="pl-11 text-[10px] font-bold uppercase tracking-[0.14em] text-ink-400">
              Cockpit Portal · Abidjan
            </p>
          </Link>

          <nav aria-label="Navigation cockpit livreur" className="space-y-1">
            {sidebarNav.map((item) => {
              const Icon = item.icon;
              const isActive = item.key === active;
              return (
                <Link
                  key={item.key}
                  href={item.href}
                  className={
                    isActive
                      ? 'flex items-center justify-between gap-3 rounded-xl bg-white/10 px-3.5 py-2.5 text-sm font-bold text-brand-400'
                      : 'flex items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-ink-400 transition-colors hover:bg-white/5 hover:text-white'
                  }
                >
                  <span className="flex items-center gap-3">
                    <Icon className={isActive ? 'h-4 w-4 text-brand-400' : 'h-4 w-4 text-ink-400'} />
                    <span>{item.label}</span>
                  </span>
                  {item.badge && (
                    <span className="rounded-pill bg-brand-500 px-2 py-0.5 text-[11px] font-extrabold text-white tabular-nums">
                      {item.badge}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="space-y-3">
          <button
            type="button"
            disabled={toggleOnlineMutation.isPending}
            onClick={() => toggleOnlineMutation.mutate(!isOnline)}
            className={
              isOnline
                ? 'flex w-full items-center justify-center gap-2 rounded-pill border border-emerald-500/30 bg-emerald-950/70 px-4 py-2.5 text-xs font-bold text-emerald-400 transition-colors hover:bg-emerald-950'
                : 'flex w-full items-center justify-center gap-2 rounded-pill border border-white/15 bg-white/5 px-4 py-2.5 text-xs font-bold text-ink-400 transition-colors hover:bg-white/10'
            }
          >
            <span
              className={
                isOnline
                  ? 'h-2.5 w-2.5 rounded-full bg-emerald-400 shadow-[0_0_8px_#34D399]'
                  : 'h-2.5 w-2.5 rounded-full bg-ink-500'
              }
            />
            <span>{isOnline ? 'En ligne · GPS actif' : 'Hors ligne · Cliquer pour activer'}</span>
          </button>

          {toggleError && (
            <p
              role="alert"
              className="rounded-xl bg-status-danger-bg px-3 py-2 text-[11px] font-semibold text-status-danger-fg"
            >
              {toggleError}
            </p>
          )}

          <Link
            href="/profil"
            className="flex items-center gap-3 border-t border-white/10 pt-4 text-left hover:opacity-90"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-500 text-xs font-extrabold text-white">
              {driverInitials}
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-white">{driverName}</p>
              <p className="truncate text-xs text-ink-400">
                {driver?.vehicleBrand ?? 'Moto'} · {driver?.plate ?? '4821 CI 01'}
              </p>
            </div>
          </Link>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Barre supérieure blanche */}
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-surface-border bg-surface/95 px-4 backdrop-blur sm:px-6">
          <div className="flex items-center gap-3 lg:hidden">
            <Link href="/">
              <Logo size="sm" subtitle="Livreur" />
            </Link>
          </div>

          <div className="hidden max-w-md flex-1 items-center gap-2.5 rounded-xl border border-surface-border bg-surface-subtle px-3.5 py-2 text-sm text-ink-500 lg:flex">
            <Search className="h-4 w-4 text-ink-400" />
            <input
              type="search"
              aria-label="Rechercher une course ou un quartier"
              placeholder="Rechercher une course, un quartier…"
              className="w-full bg-transparent text-sm text-ink-950 placeholder:text-ink-400 focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              disabled={toggleOnlineMutation.isPending}
              onClick={() => toggleOnlineMutation.mutate(!isOnline)}
              className={
                isOnline
                  ? 'inline-flex items-center gap-1.5 rounded-pill bg-status-success-bg px-3 py-1.5 text-xs font-bold text-status-success-fg lg:hidden'
                  : 'inline-flex items-center gap-1.5 rounded-pill bg-status-danger-bg px-3 py-1.5 text-xs font-bold text-status-danger-fg lg:hidden'
              }
            >
              <span
                className={
                  isOnline
                    ? 'h-2 w-2 rounded-full bg-status-success-fg'
                    : 'h-2 w-2 rounded-full bg-status-danger-fg'
                }
              />
              <span>{isOnline ? 'En ligne' : 'Hors ligne'}</span>
            </button>

            <Link
              href={firstOffer ? `/proposition?id=${firstOffer.id}` : '/proposition'}
              aria-label="Notifications offres"
              className="relative hidden h-10 w-10 items-center justify-center rounded-xl border border-surface-border bg-surface text-ink-700 hover:bg-surface-muted sm:flex"
            >
              <Bell className="h-4 w-4" />
              {pendingOffers.length > 0 && (
                <span className="absolute right-2.5 top-2.5 h-2 w-2 rounded-full bg-brand-500" />
              )}
            </Link>

            <Link
              href="/gains"
              className="inline-flex items-center gap-2 rounded-xl border border-surface-border bg-surface px-3.5 py-2 text-sm font-extrabold text-ink-950 tabular-nums hover:bg-surface-muted"
            >
              <Wallet className="h-4 w-4 text-ink-700" />
              <span>{formatFcfa(wallet?.balanceFcfa ?? driver?.walletBalanceFcfa ?? 34200)}</span>
            </Link>

            <span className="hidden text-xs font-semibold text-ink-500 xl:inline">
              Abidjan · UTC+0
            </span>
          </div>
        </header>

        <main className="flex-1 p-4 pb-24 sm:p-6 lg:pb-8">
          {(pageTitle || rightAction) && (
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                {pageTitle && (
                  <h1 className="text-2xl font-extrabold tracking-tight text-ink-950">
                    {pageTitle}
                  </h1>
                )}
                {pageSubtitle && <p className="mt-0.5 text-sm text-ink-500">{pageSubtitle}</p>}
              </div>
              {rightAction}
            </div>
          )}
          {children}
        </main>
      </div>

      {/* Navigation mobile inférieure (< 1024px) */}
      <footer className="fixed inset-x-0 bottom-0 z-30 border-t border-surface-border bg-surface/95 px-3 py-2 backdrop-blur lg:hidden">
        <nav aria-label="Navigation mobile livreur" className="grid grid-cols-4 gap-1">
          {MOBILE_TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = tab.key === active;
            return (
              <Link
                key={tab.key}
                href={tab.href}
                className={
                  isActive
                    ? 'flex flex-col items-center gap-1 rounded-2xl bg-brand-50 py-1.5 text-xs font-bold text-brand-500'
                    : 'flex flex-col items-center gap-1 rounded-2xl py-1.5 text-xs font-medium text-ink-500'
                }
              >
                <Icon className="h-5 w-5" />
                <span>{tab.label}</span>
              </Link>
            );
          })}
        </nav>
      </footer>
      </div>
    </DriverAuthGate>
  );
}

export function DriverHeader({
  title,
  backHref,
  rightSlot,
}: {
  title: string;
  backHref?: string;
  rightSlot?: ReactNode;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <div className="flex min-w-0 items-center gap-2.5">
        {backHref && (
          <Link
            href={backHref}
            aria-label="Retour"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-surface-muted text-ink-950 hover:bg-ink-100"
          >
            <ArrowLeft className="h-5 w-5" />
          </Link>
        )}
        <h1 className="truncate text-lg font-extrabold tracking-tight text-ink-950">{title}</h1>
      </div>
      {rightSlot}
    </div>
  );
}

export function DriverBottomNav({
  active,
}: {
  active: 'accueil' | 'gains' | 'historique' | 'profil';
}) {
  return (
    <nav aria-label="Navigation livreur" className="grid grid-cols-4 gap-1">
      {MOBILE_TABS.map((tab) => {
        const Icon = tab.icon;
        const isActive = (tab.key === 'dashboard' && active === 'accueil') || tab.key === active;
        return (
          <Link
            key={tab.key}
            href={tab.href}
            className={
              isActive
                ? 'flex flex-col items-center gap-1 rounded-2xl bg-brand-50 py-2 text-xs font-bold text-brand-500'
                : 'flex flex-col items-center gap-1 rounded-2xl py-2 text-xs font-medium text-ink-500'
            }
          >
            <Icon className="h-5 w-5" />
            <span>{tab.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
