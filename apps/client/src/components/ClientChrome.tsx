'use client';

import { formatCiPhone, isTerminalOrderStatus } from '@boro/core';
import { Logo, ThemeToggle } from '@boro/ui';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowLeft,
  Bell,
  ChevronRight,
  Clock,
  HelpCircle,
  Home,
  LifeBuoy,
  MapPin,
  Menu,
  Package,
  Settings,
  User,
  Wallet,
  X,
} from 'lucide-react';
import Link from 'next/link';
import { useState, type ReactNode } from 'react';

import { getClientInitials, useClientSession } from '@/components/ClientAuthGate';
import { useClientData } from '@/providers/ClientProviders';

export type ClientTabKey = 'accueil' | 'historique' | 'adresses' | 'pro' | 'portefeuille' | 'profil';

const WEB_NAV: ReadonlyArray<{ key: ClientTabKey; label: string; href: string }> = [
  { key: 'accueil', label: 'Commander', href: '/accueil' },
  { key: 'historique', label: 'Mes courses', href: '/historique' },
  { key: 'portefeuille', label: 'Portefeuille', href: '/portefeuille' },
  { key: 'adresses', label: 'Adresses', href: '/adresses' },
];

const MOBILE_TABS: ReadonlyArray<{
  key: 'accueil' | 'historique' | 'adresses' | 'profil';
  label: string;
  href: string;
  icon: typeof Home;
}> = [
  { key: 'accueil', label: 'Commander', href: '/accueil', icon: Home },
  { key: 'historique', label: 'Courses', href: '/historique', icon: Clock },
  { key: 'adresses', label: 'Adresses', href: '/adresses', icon: MapPin },
  { key: 'profil', label: 'Profil', href: '/profil', icon: User },
];

const DRAWER_LINKS = [
  { label: 'Commander un colis', href: '/accueil', icon: Package },
  { label: 'Mes courses', href: '/historique', icon: Clock },
  { label: 'Adresses favorites', href: '/adresses', icon: MapPin },
  { label: 'Portefeuille', href: '/portefeuille', icon: Wallet },
  { label: 'Paramètres', href: '/profil', icon: Settings },
  { label: "Centre d'aide", href: '/aide', icon: LifeBuoy },
] as const;

export interface ClientWebShellProps {
  active?: ClientTabKey;
  fullBleed?: boolean;
  pageTitle?: string;
  pageSubtitle?: string;
  backHref?: string;
  rightAction?: ReactNode;
  children: ReactNode;
}

/**
 * Gabarit Web-first FastLivrô Client inspiré de Lalamove :
 * - Barre supérieure blanche nette avec onglets soulignés orange, icônes Paramètres/Aide et compte
 * - Tiroir latéral mobile épuré (icônes orange + zone Abidjan)
 */
export function ClientWebShell({
  active = 'accueil',
  fullBleed = false,
  pageTitle,
  pageSubtitle,
  backHref,
  rightAction,
  children,
}: ClientWebShellProps) {
  const data = useClientData();
  const { data: session } = useClientSession();
  const profile = session?.user;
  const clientId = profile?.id ?? '';
  const [drawerOpen, setDrawerOpen] = useState(false);

  const { data: orders } = useQuery({
    queryKey: ['client-orders', clientId],
    queryFn: () => data.orders.listOrders({ clientId }),
    enabled: Boolean(profile),
  });

  const activeOrder = orders?.find((o) => !isTerminalOrderStatus(o.status));
  const bellHref = activeOrder
    ? activeOrder.status === 'en_attente'
      ? `/recherche?id=${activeOrder.publicRef}`
      : `/course?id=${activeOrder.publicRef}`
    : '/historique';

  const displayName = profile?.fullName ?? 'Visiteur';
  const initials = getClientInitials(profile);

  return (
    <div className="client-canvas flex min-h-screen w-full flex-col bg-[#F4F7FB] text-ink-950">
      <header className="client-surface sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 backdrop-blur-xl">
        <div className="mx-auto flex h-16 w-full max-w-[1600px] items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-4 lg:gap-8">
            {/* Bouton tiroir mobile (style Lalamove) */}
            <button
              type="button"
              aria-label="Ouvrir le menu latéral"
              onClick={() => setDrawerOpen(true)}
              className="flex h-10 w-10 items-center justify-center rounded-xl text-ink-700 hover:bg-[#FAF8F5] lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>

            <Link href="/" className="shrink-0 transition-transform duration-200 hover:scale-[1.02]">
              <Logo size="md" />
            </Link>

            <nav aria-label="Navigation principale client" className="hidden items-center gap-1 lg:flex">
              {WEB_NAV.map((item) => {
                const isActive = item.key === active;
                return (
                  <Link
                    key={item.key}
                    href={item.href}
                    className={
                      isActive
                        ? 'relative flex h-16 items-center px-4 text-sm font-extrabold text-brand-500 after:absolute after:inset-x-2 after:bottom-0 after:h-[2.5px] after:rounded-full after:bg-brand-500'
                        : 'boro-nav-underline flex h-16 items-center px-4 text-sm font-semibold text-ink-500 transition-colors hover:text-ink-950'
                    }
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <ThemeToggle />
            <Link
              href="/profil"
              aria-label="Paramètres"
              className="hidden h-9 w-9 items-center justify-center rounded-full text-ink-500 transition-colors hover:bg-slate-100 hover:text-ink-950 md:flex"
            >
              <Settings className="h-4 w-4" />
            </Link>
            <Link
              href="/aide"
              aria-label="Centre d'aide"
              className="hidden h-9 w-9 items-center justify-center rounded-full text-ink-500 transition-colors hover:bg-[#FAF8F5] hover:text-ink-950 md:flex"
            >
              <HelpCircle className="h-4 w-4" />
            </Link>

            {!profile ? (
              <div className="flex items-center gap-2 pl-1">
                <Link
                  href="/connexion?next=/accueil"
                  className="inline-flex min-h-[38px] items-center justify-center rounded-lg border border-[#DCD7CF] bg-white px-4 text-sm font-bold text-ink-950 transition-colors hover:border-brand-400 hover:text-brand-600"
                >
                  Se connecter
                </Link>
                <Link
                  href="/inscription?next=/accueil"
                  className="hidden min-h-[38px] items-center justify-center rounded-lg bg-brand-500 px-4 text-sm font-bold text-white shadow-cta transition-colors hover:bg-brand-600 sm:inline-flex"
                >
                  S&apos;inscrire
                </Link>
              </div>
            ) : (
              <>
                <Link
                  href="/profil"
                  className="inline-flex items-center gap-2 rounded-pill border border-[#EAE6E0] bg-[#FAF8F5] py-1.5 pl-1.5 pr-3 text-sm font-semibold text-ink-950 transition-colors hover:border-brand-300 hover:bg-white"
                >
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-ink-950 font-mono text-xs font-bold text-white">
                    {initials}
                  </span>
                  <span className="hidden sm:inline">{displayName}</span>
                </Link>
                <Link
                  href={bellHref}
                  aria-label="Course en cours"
                  className="relative flex h-10 w-10 items-center justify-center rounded-full border border-[#EAE6E0] bg-white text-ink-700 transition-colors hover:border-brand-300 hover:text-brand-600"
                >
                  <Bell className="h-4 w-4" />
                  {activeOrder && (
                    <span className="absolute right-2 top-2 h-2.5 w-2.5 rounded-full bg-brand-500 ring-2 ring-white" />
                  )}
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Tiroir latéral mobile épuré (fidèle à la capture Lalamove) */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            onClick={() => setDrawerOpen(false)}
            className="fixed inset-0 bg-black/45 backdrop-blur-[2px]"
          />
          <aside className="relative z-10 flex h-full w-[290px] max-w-[85vw] flex-col bg-white shadow-elevated">
            <div className="flex items-start justify-between border-b border-[#F0ECE6] bg-[#FAF8F5] p-6">
              <div className="space-y-2.5">
                <div className="flex h-14 w-14 items-center justify-center rounded-full bg-ink-200 text-lg font-extrabold text-white">
                  {profile ? initials : <User className="h-7 w-7" />}
                </div>
                {profile ? (
                  <div>
                    <p className="text-base font-extrabold text-ink-950">{profile.fullName}</p>
                    <p className="font-mono text-xs text-ink-500">
                      {formatCiPhone(profile.phone)}
                    </p>
                  </div>
                ) : (
                  <div className="flex items-center gap-2 pt-1">
                    <Link
                      href="/inscription?next=/accueil"
                      onClick={() => setDrawerOpen(false)}
                      className="rounded-lg bg-brand-500 px-3 py-1.5 text-xs font-bold text-white"
                    >
                      S&apos;inscrire
                    </Link>
                    <Link
                      href="/connexion?next=/accueil"
                      onClick={() => setDrawerOpen(false)}
                      className="rounded-lg border border-[#DCD7CF] bg-white px-3 py-1.5 text-xs font-bold text-ink-950"
                    >
                      Connexion
                    </Link>
                  </div>
                )}
              </div>
              <button
                type="button"
                aria-label="Fermer le menu"
                onClick={() => setDrawerOpen(false)}
                className="flex h-9 w-9 items-center justify-center rounded-full text-ink-500 hover:bg-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <nav className="flex-1 space-y-1 p-4">
              {DRAWER_LINKS.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setDrawerOpen(false)}
                    className="flex items-center gap-3.5 rounded-xl px-3.5 py-3 text-sm font-semibold text-ink-950 transition-colors hover:bg-[#FAF8F5]"
                  >
                    <Icon className="h-5 w-5 text-brand-500" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>

            <div className="border-t border-[#F0ECE6] px-6 py-4">
              <div className="flex items-center justify-between text-sm font-semibold text-ink-700">
                <span>Vous êtes dans la zone Abidjan</span>
                <ChevronRight className="h-4 w-4 text-ink-400" />
              </div>
            </div>
          </aside>
        </div>
      )}

      <main
        className={
          fullBleed
            ? 'flex-1 pb-20 lg:pb-0'
            : 'mx-auto w-full max-w-[1280px] flex-1 px-4 py-8 pb-24 sm:px-6 lg:pb-12'
        }
      >
        {!fullBleed && (pageTitle || backHref) && (
          <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              {backHref && (
                <Link
                  href={backHref}
                  aria-label="Retour"
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-[#EAE4DC] bg-white text-ink-950 shadow-card transition-all duration-200 hover:-translate-x-0.5 hover:border-brand-300 hover:text-brand-600"
                >
                  <ArrowLeft className="h-5 w-5" />
                </Link>
              )}
              <div>
                {pageTitle && (
                  <h1 className="text-2xl font-extrabold tracking-tight text-ink-950 sm:text-3xl">
                    {pageTitle}
                  </h1>
                )}
                {pageSubtitle && <p className="mt-1 text-sm text-ink-500">{pageSubtitle}</p>}
              </div>
            </div>
            {rightAction}
          </div>
        )}
        {children}
      </main>

      {/* Barre tactile mobile inférieure (< 1024px) */}
      <footer className="fixed inset-x-0 bottom-0 z-30 border-t border-[#EAE6E0] bg-white/95 px-3 py-2 backdrop-blur-xl lg:hidden">
        <nav aria-label="Navigation mobile client" className="grid grid-cols-4 gap-1">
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
  );
}

export function MobileHeader({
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

export function ClientBottomNav({
  active,
}: {
  active: 'accueil' | 'historique' | 'adresses' | 'profil';
}) {
  return (
    <nav aria-label="Navigation client" className="grid grid-cols-4 gap-1">
      {MOBILE_TABS.map((tab) => {
        const Icon = tab.icon;
        const isActive = tab.key === active;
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
