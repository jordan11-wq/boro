'use client';

import { Card, Logo, MotoIcon } from '@boro/ui';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  BarChart3,
  Bell,
  CheckCheck,
  LayoutDashboard,
  LifeBuoy,
  LogOut,
  Map,
  Package,
  Search,
  Settings,
  Tag,
  UserPlus,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState, type ComponentType, type ReactNode } from 'react';

import { AdminAuthGate, useAdminSession } from '@/components/AdminAuthGate';
import { useAdminData } from '@/providers/AdminProviders';

const PERMISSION_LABELS: Record<string, string> = {
  super_admin: 'Super-admin',
  dispatch: 'Dispatch',
  support: 'Support',
  comptable: 'Comptable',
};

export type AdminNavKey =
  | 'dashboard'
  | 'carte'
  | 'commandes'
  | 'livreurs'
  | 'clients'
  | 'tarifs'
  | 'finances'
  | 'support'
  | 'statistiques'
  | 'parametres';

export interface AdminShellProps {
  active: AdminNavKey;
  title: string;
  breadcrumb?: string;
  searchPlaceholder?: string;
  searchValue?: string;
  onSearchChange?: (value: string) => void;
  headerAction?: ReactNode;
  children: ReactNode;
}

/**
 * Gabarit Centre de pilotage FastLivrô Admin :
 * sidebar blanche épurée (actif orange doux), top bar Sync temps réel + UTC+0 Abidjan.
 */
export function AdminShell({
  active,
  title,
  breadcrumb = 'Dispatch en temps réel',
  searchPlaceholder = 'Rechercher…',
  searchValue,
  onSearchChange,
  headerAction,
  children,
}: AdminShellProps) {
  const router = useRouter();
  const data = useAdminData();
  const queryClient = useQueryClient();
  const { data: session } = useAdminSession();

  const { data: drivers = [] } = useQuery({
    queryKey: ['admin-drivers'],
    queryFn: () => data.drivers.listDrivers(),
  });

  const { data: reports = [] } = useQuery({
    queryKey: ['admin-reports'],
    queryFn: () => data.admin.listReports(),
  });

  const { data: notifications = [] } = useQuery({
    queryKey: ['admin-notifications'],
    queryFn: () => data.admin.listNotifications(),
    refetchInterval: 10_000,
  });

  const [notifOpen, setNotifOpen] = useState(false);
  const [liveToast, setLiveToast] = useState<{ title: string; body: string; href: string } | null>(
    null,
  );
  const lastSeenNotifIdRef = useRef<string | null>(null);

  const unreadNotifications = notifications.filter((n) => !n.readAt);
  const newestNotif = notifications[0];

  useEffect(() => {
    if (!newestNotif) return;
    if (lastSeenNotifIdRef.current === null) {
      lastSeenNotifIdRef.current = newestNotif.id;
      return;
    }
    if (newestNotif.id !== lastSeenNotifIdRef.current && !newestNotif.readAt) {
      lastSeenNotifIdRef.current = newestNotif.id;
      setLiveToast({
        title: newestNotif.title,
        body: newestNotif.body,
        href: newestNotif.targetHref,
      });
    }
  }, [newestNotif]);

  useEffect(() => {
    if (!liveToast) return;
    const t = setTimeout(() => setLiveToast(null), 7000);
    return () => clearTimeout(t);
  }, [liveToast]);

  const markReadMutation = useMutation({
    mutationFn: (id: string) => data.admin.markNotificationRead(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin-notifications'] });
    },
  });

  const markAllReadMutation = useMutation({
    mutationFn: () => data.admin.markAllNotificationsRead(),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin-notifications'] });
    },
  });

  const signOutMutation = useMutation({
    mutationFn: () => data.auth.signOut('admin'),
    onSuccess: () => {
      queryClient.clear();
      if (typeof window !== 'undefined') {
        const basePath = (process.env.NEXT_PUBLIC_BASE_PATH ?? '').replace(/\/+$/, '');
        window.location.assign(`${basePath}/login`);
      } else {
        router.push('/login');
      }
    },
  });

  const adminName = session?.user.fullName?.trim() || 'Administrateur FastLivrô';
  const adminRoleLabel =
    (session?.user.staffPermission && PERMISSION_LABELS[session.user.staffPermission]) ||
    'Équipe FastLivrô';
  const adminInitials =
    adminName
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() ?? '')
      .join('') || 'AD';

  const pendingDriversCount = drivers.filter((d) => d.status === 'en_attente').length;
  const openReportsCount = reports.filter((r) => r.status !== 'resolu').length;

  const navItems: ReadonlyArray<{
    key: AdminNavKey;
    label: string;
    href: string;
    icon: ComponentType<{ className?: string }>;
    badge?: string;
  }> = [
    { key: 'dashboard', label: 'Tableau de bord', href: '/', icon: LayoutDashboard },
    { key: 'carte', label: 'Carte en direct', href: '/carte', icon: Map },
    { key: 'commandes', label: 'Commandes', href: '/commandes', icon: Package },
    {
      key: 'livreurs',
      label: 'Livreurs',
      href: '/livreurs',
      icon: MotoIcon,
      badge: drivers.length ? String(drivers.length) : undefined,
    },
    { key: 'clients', label: 'Clients Pro', href: '/clients', icon: Users },
    { key: 'finances', label: 'Finances', href: '/finances', icon: Wallet },
    { key: 'tarifs', label: 'Tarifs', href: '/tarifs', icon: Tag },
    {
      key: 'support',
      label: 'Support',
      href: '/support',
      icon: LifeBuoy,
      badge: openReportsCount > 0 ? String(openReportsCount) : undefined,
    },
    { key: 'statistiques', label: 'Statistiques', href: '/statistiques', icon: BarChart3 },
    { key: 'parametres', label: 'Paramètres', href: '/parametres', icon: Settings },
  ];

  return (
    <AdminAuthGate requireAuth>
      <div className="flex min-h-screen bg-surface-subtle text-ink-950">
      <aside className="hidden w-64 shrink-0 flex-col justify-between border-r border-surface-border bg-surface p-5 lg:flex">
        <div className="space-y-7">
          <Link href="/" className="block space-y-0.5">
            <Logo size="md" subtitle="Admin" />
            <p className="pl-11 text-xs font-medium text-ink-400">Abidjan Dispatch</p>
          </Link>

          <nav aria-label="Navigation principale" className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = item.key === active;
              return (
                <Link
                  key={item.key}
                  href={item.href}
                  className={
                    isActive
                      ? 'flex items-center justify-between rounded-xl bg-brand-50 px-3.5 py-2.5 text-sm font-bold text-brand-600'
                      : 'flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium text-ink-700 transition-colors hover:bg-surface-muted hover:text-ink-950'
                  }
                >
                  <span className="flex items-center gap-3">
                    <Icon className={isActive ? 'h-4 w-4 text-brand-500' : 'h-4 w-4 text-ink-400'} />
                    <span>{item.label}</span>
                  </span>
                  {item.badge && (
                    <span className="rounded-pill bg-surface-muted px-2 py-0.5 text-[11px] font-bold text-ink-500 tabular-nums">
                      {item.badge}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center justify-between border-t border-surface-border pt-4">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-ink-950 text-xs font-extrabold text-white">
              {adminInitials}
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-ink-950">{adminName}</p>
              <p className="truncate text-xs text-ink-500">{adminRoleLabel}</p>
            </div>
          </div>
          <button
            type="button"
            aria-label="Déconnexion"
            disabled={signOutMutation.isPending}
            onClick={() => signOutMutation.mutate()}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-ink-400 hover:bg-surface-muted hover:text-ink-950 disabled:opacity-50"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-3 border-b border-surface-border bg-surface/95 px-4 py-3.5 backdrop-blur sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <Link href="/" className="lg:hidden">
              <Logo size="sm" showWordmark={false} />
            </Link>
            <div className="min-w-0">
              <h1 className="truncate text-xl font-extrabold tracking-tight text-ink-950">
                {title}
              </h1>
              <div className="mt-0.5 flex items-center gap-3 text-xs text-ink-500">
                <span>{breadcrumb}</span>
                <span className="inline-flex items-center gap-1.5 font-semibold text-status-success-fg">
                  <span className="h-2 w-2 rounded-full bg-status-success-fg" />
                  Sync temps réel
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="hidden w-64 items-center gap-2 rounded-xl border border-surface-border bg-surface-subtle px-3.5 py-2 text-sm text-ink-500 md:flex">
              <Search className="h-4 w-4 shrink-0 text-ink-400" />
              <input
                type="search"
                aria-label="Recherche globale"
                placeholder={searchPlaceholder}
                value={searchValue}
                onChange={onSearchChange ? (e) => onSearchChange(e.target.value) : undefined}
                className="w-full bg-transparent text-sm text-ink-950 placeholder:text-ink-400 focus:outline-none"
              />
            </div>

            <span className="hidden rounded-xl border border-surface-border bg-surface-subtle px-3 py-2 text-xs font-bold text-ink-700 xl:inline-block">
              UTC+0 · Abidjan
            </span>

            {headerAction}

            <div className="relative">
              <button
                type="button"
                aria-label="Notifications"
                aria-expanded={notifOpen}
                onClick={() => setNotifOpen((v) => !v)}
                className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-surface-border bg-surface text-ink-700 hover:bg-surface-muted"
              >
                <Bell className="h-4 w-4" />
                {(unreadNotifications.length > 0 || pendingDriversCount > 0) && (
                  <span className="absolute -right-1 -top-1 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-brand-500 px-1 text-[10px] font-extrabold text-white shadow-cta tabular-nums">
                    {unreadNotifications.length > 0
                      ? unreadNotifications.length
                      : pendingDriversCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 top-12 z-40 w-80 overflow-hidden rounded-2xl border border-surface-border bg-surface shadow-elevated sm:w-96">
                  <div className="flex items-center justify-between border-b border-surface-border px-4 py-3">
                    <div>
                      <p className="text-sm font-extrabold text-ink-950">Notifications en direct</p>
                      <p className="text-[11px] text-ink-500">
                        Inscriptions +225, dossiers livreurs et alertes
                      </p>
                    </div>
                    {unreadNotifications.length > 0 && (
                      <button
                        type="button"
                        onClick={() => markAllReadMutation.mutate()}
                        className="inline-flex items-center gap-1 text-xs font-bold text-brand-600 hover:underline"
                      >
                        <CheckCheck className="h-3.5 w-3.5" />
                        Tout lire
                      </button>
                    )}
                  </div>

                  <div className="max-h-80 divide-y divide-surface-border overflow-y-auto">
                    {notifications.length === 0 ? (
                      <div className="p-5 text-center text-xs text-ink-500">
                        Aucune nouvelle notification pour l&apos;instant. Les inscriptions +225
                        apparaîtront ici en temps réel.
                      </div>
                    ) : (
                      notifications.map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => {
                            if (!n.readAt) markReadMutation.mutate(n.id);
                            setNotifOpen(false);
                            router.push(n.targetHref);
                          }}
                          className={`flex w-full items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-surface-subtle ${
                            n.readAt ? 'opacity-70' : 'bg-brand-50/40'
                          }`}
                        >
                          <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
                            <UserPlus className="h-4 w-4" />
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2">
                              <p className="truncate text-xs font-extrabold text-ink-950">
                                {n.title}
                              </p>
                              {!n.readAt && (
                                <span className="h-2 w-2 shrink-0 rounded-full bg-brand-500" />
                              )}
                            </div>
                            <p className="mt-0.5 text-xs text-ink-600">{n.body}</p>
                            <p className="mt-1 text-[10px] font-medium text-ink-400">
                              {new Date(n.createdAt).toLocaleString('fr-CI', {
                                day: '2-digit',
                                month: '2-digit',
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </p>
                          </div>
                        </button>
                      ))
                    )}
                  </div>

                  {pendingDriversCount > 0 && (
                    <div className="border-t border-surface-border bg-surface-subtle px-4 py-2.5 text-center">
                      <Link
                        href="/livreurs/en-attente"
                        onClick={() => setNotifOpen(false)}
                        className="text-xs font-bold text-brand-600 hover:underline"
                      >
                        Voir les {pendingDriversCount} dossier(s) livreur en attente ›
                      </Link>
                    </div>
                  )}
                </div>
              )}
            </div>
            <button
              type="button"
              aria-label="Profil administrateur"
              title={`${adminName} · ${adminRoleLabel}`}
              onClick={() => signOutMutation.mutate()}
              className="flex h-10 w-10 items-center justify-center rounded-full bg-ink-950 text-xs font-extrabold text-white"
            >
              {adminInitials}
            </button>
          </div>
        </header>

        {/* Navigation rapide sur mobile (< 1024px) */}
        <nav
          aria-label="Navigation mobile"
          className="flex items-center gap-1.5 overflow-x-auto border-b border-surface-border bg-surface px-4 py-2 lg:hidden"
        >
          {navItems.map((item) => {
            const isActive = item.key === active;
            return (
              <Link
                key={item.key}
                href={item.href}
                className={
                  isActive
                    ? 'shrink-0 rounded-pill bg-brand-500 px-3.5 py-1.5 text-xs font-bold text-white'
                    : 'shrink-0 rounded-pill bg-surface-muted px-3.5 py-1.5 text-xs font-semibold text-ink-700'
                }
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <main className="flex-1 space-y-5 p-4 sm:p-6">
          {liveToast && (
            <div
              role="status"
              className="flex items-center justify-between gap-3 rounded-2xl border border-brand-200 bg-brand-50 px-4 py-3 text-sm shadow-card"
            >
              <Link
                href={liveToast.href}
                onClick={() => setLiveToast(null)}
                className="flex min-w-0 items-center gap-3"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-500 text-white">
                  <UserPlus className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <p className="font-extrabold text-ink-950">{liveToast.title}</p>
                  <p className="truncate text-xs text-ink-700">{liveToast.body}</p>
                </div>
              </Link>
              <button
                type="button"
                aria-label="Fermer la notification"
                onClick={() => setLiveToast(null)}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-ink-500 hover:bg-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          )}
          {children}
        </main>
      </div>
      </div>
    </AdminAuthGate>
  );
}

export interface KpiCardItem {
  label: string;
  value: string;
  delta?: string;
  deltaPositive?: boolean;
  sublabel: string;
  icon: ReactNode;
}

export function AdminKpiStrip({ items }: { items: readonly KpiCardItem[] }) {
  const colsClass =
    items.length === 4
      ? 'grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4'
      : 'grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5';

  return (
    <section aria-label="Indicateurs clés" className={`grid ${colsClass}`}>
      {items.map((kpi) => (
        <Card key={kpi.label} padding="lg" className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-squircle bg-ink-950 text-white">
              {kpi.icon}
            </div>
            {kpi.delta && (
              <span
                className={
                  kpi.deltaPositive
                    ? 'rounded-pill bg-status-success-bg px-2.5 py-1 text-xs font-bold text-status-success-fg'
                    : 'rounded-pill bg-status-warning-bg px-2.5 py-1 text-xs font-bold text-status-warning-fg'
                }
              >
                {kpi.delta}
              </span>
            )}
          </div>
          <div>
            <p className="text-xs font-semibold text-ink-500">{kpi.label}</p>
            <p className="mt-1 text-2xl font-extrabold tracking-tight text-ink-950 tabular-nums">
              {kpi.value}
            </p>
            <p className="mt-0.5 text-xs text-ink-400">{kpi.sublabel}</p>
          </div>
        </Card>
      ))}
    </section>
  );
}
