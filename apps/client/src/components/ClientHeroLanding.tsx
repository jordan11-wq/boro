'use client';

import {
  DEFAULT_PRICING,
  PRIORITY_FEE_OPTIONS,
  VEHICLE_META,
  VEHICLE_TYPES,
  computeQuote,
  formatFcfa,
  type VehicleType,
} from '@boro/core';
import { Logo, MotoIcon, PriceTag, StatusBadge, VehicleIllustration } from '@boro/ui';
import {
  ArrowRight,
  CheckCircle2,
  MapPin,
  Menu,
  ShieldCheck,
  Wallet,
  X,
} from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';

import { useClientSession } from '@/components/ClientAuthGate';
import { FadeInView } from '@/components/MotionPrimitives';
import { useOrderDraftStore } from '@/stores/useOrderDraftStore';

const HERO_NAV_LINKS = [
  { label: 'Accueil', href: '/' },
  { label: 'Commander', href: '/accueil' },
  { label: 'Tarifs & Véhicules', href: '/vehicule' },
  { label: 'Mes courses', href: '/historique' },
] as const;

const HERO_PILLARS = [
  { value: '21', line1: 'communes du', line2: 'Grand Abidjan' },
  { value: '1 000 F', line1: 'moto dès', line2: '5 km inclus' },
  { value: '6', line1: 'types de', line2: 'véhicules' },
  { value: 'PIN + photo', line1: 'preuve de', line2: 'livraison' },
] as const;

const QUICK_ROUTES = [
  {
    id: 'yopougon-local',
    presetId: 'yopougon-local',
    label: 'Yopougon Siporex → Niangon Nord',
    distanceMeters: 4000,
    eta: '14 min',
  },
  {
    id: 'yopougon-adjame',
    presetId: 'yopougon-adjame',
    label: 'Yopougon → Adjamé',
    distanceMeters: 8000,
    eta: '22 min',
  },
  {
    id: 'marcory-cocody',
    presetId: 'marcory-cocody',
    label: 'Marcory Zone 4 → Cocody Angré',
    distanceMeters: 10000,
    eta: '26 min',
  },
  {
    id: 'marcory-yopougon',
    presetId: 'marcory-yopougon',
    label: 'Marcory → Yopougon Niangon',
    distanceMeters: 15000,
    eta: '35 min',
  },
] as const;

const SHOWCASE_VEHICLES: readonly VehicleType[] = VEHICLE_TYPES;

const HOW_IT_WORKS = [
  {
    step: '01',
    title: 'Indiquez le départ et l’arrivée',
    description:
      'Posez vos points sur la carte d’Abidjan avec un repère clair (pharmacie, carrefour, portail) et le numéro +225 du contact.',
    meta: 'Adapté aux rues sans nom',
    icon: MapPin,
  },
  {
    step: '02',
    title: 'Voyez votre prix fixe et commandez',
    description:
      'Choisissez votre véhicule dès 1 000 FCFA (5 km inclus en moto). Votre commande est envoyée aux livreurs indépendants les plus proches.',
    meta: 'Tarif affiché avant validation',
    icon: MotoIcon,
  },
  {
    step: '03',
    title: 'Suivez le colis jusqu’à la remise',
    description:
      'Suivez la livraison sur la carte, partagez le lien par WhatsApp et sécurisez la remise avec un code SMS à 4 chiffres + photo.',
    meta: 'Preuve de livraison garantie',
    icon: ShieldCheck,
  },
] as const;

export function ClientHeroLanding() {
  const router = useRouter();
  const { data: session } = useClientSession();
  const selectPreset = useOrderDraftStore((s) => s.selectPreset);
  const setVehicleType = useOrderDraftStore((s) => s.setVehicleType);
  const setDriverBoostFcfa = useOrderDraftStore((s) => s.setDriverBoostFcfa);

  const isSignedIn = Boolean(session?.user);
  const orderEntryHref = isSignedIn ? '/accueil' : '/inscription?next=/accueil';
  const shortUserName = session?.user.fullName?.trim().split(/\s+/)[0] ?? 'Mon compte';

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  const [selectedRouteId, setSelectedRouteId] = useState<string>(QUICK_ROUTES[0].id);
  const [selectedVehicle, setSelectedVehicle] = useState<VehicleType>('moto');
  const [selectedBoost, setSelectedBoost] = useState<number>(0);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 56);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const activeRoute = QUICK_ROUTES.find((r) => r.id === selectedRouteId) ?? QUICK_ROUTES[0];

  const liveEstimate = computeQuote(
    selectedVehicle,
    activeRoute.distanceMeters,
    { priorityFeeFcfa: selectedBoost },
    new Date('2026-12-11T14:00:00Z'),
  );

  const handleBookSimulatedRoute = () => {
    selectPreset(activeRoute.presetId);
    setVehicleType(selectedVehicle);
    setDriverBoostFcfa(selectedBoost);
    router.push(orderEntryHref);
  };

  return (
    <div className="min-h-screen bg-[#F6F4F0] text-ink-950">
      {/* Barre de navigation flottante au scroll */}
      {scrolled && (
        <header className="fixed inset-x-0 top-2.5 z-50 mx-auto max-w-[1320px] px-3 sm:px-4">
          <div className="flex h-14 items-center justify-between gap-3 rounded-2xl border border-[#E5E0D8] bg-white/95 px-4 shadow-glass backdrop-blur-md sm:h-16 sm:px-5">
            <Link href="/" className="inline-flex shrink-0 items-center">
              <Logo size="sm" />
            </Link>

            <nav aria-label="Navigation flottante" className="hidden items-center gap-7 lg:flex">
              {HERO_NAV_LINKS.map((item) => (
                <Link
                  key={item.label}
                  href={item.href === '/accueil' ? orderEntryHref : item.href}
                  className="boro-nav-underline text-sm font-semibold text-ink-700 transition-colors hover:text-brand-600"
                >
                  {item.label}
                </Link>
              ))}
            </nav>

            <div className="flex items-center gap-2">
              {isSignedIn ? (
                <Link
                  href="/profil"
                  className="hidden whitespace-nowrap rounded-pill px-3.5 py-2 text-sm font-bold text-ink-700 transition-colors hover:bg-surface-muted hover:text-ink-950 sm:inline-flex"
                >
                  {session?.user.fullName}
                </Link>
              ) : (
                <Link
                  href="/connexion?next=/accueil"
                  className="hidden whitespace-nowrap rounded-pill px-3.5 py-2 text-sm font-bold text-ink-700 transition-colors hover:bg-surface-muted hover:text-ink-950 sm:inline-flex"
                >
                  Se connecter
                </Link>
              )}
              <Link
                href={orderEntryHref}
                className="boro-btn-magnetic inline-flex items-center gap-1.5 whitespace-nowrap rounded-pill bg-brand-500 px-4 py-2 text-xs font-extrabold text-white shadow-cta sm:px-5 sm:py-2.5 sm:text-sm"
              >
                <span>Commander</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </header>
      )}

      {/* =================================================================== */}
      {/* HERO ÉPURÉE — TÉLÉPHONE INTERACTIF EN DIRECT (SANS PHOTO LIVREUR)   */}
      {/* =================================================================== */}
      <section
        className="relative flex min-h-[580px] flex-col justify-between overflow-hidden text-white sm:min-h-[640px]"
        style={{
          background:
            'radial-gradient(ellipse 65% 60% at 74% 48%, rgba(240, 90, 40, 0.28) 0%, rgba(28, 17, 13, 0.96) 56%, #140D0A 100%)',
        }}
      >
        {/* Quadrillage discret de fond */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(255, 198, 170, 0.14) 1px, transparent 1px), linear-gradient(to bottom, rgba(255, 198, 170, 0.14) 1px, transparent 1px)',
            backgroundSize: '64px 64px',
            maskImage: 'radial-gradient(circle at 70% 50%, black 20%, transparent 78%)',
          }}
        />

        {/* Barre de navigation transparente */}
        <header className="relative z-20 mx-auto flex w-full max-w-[1320px] items-center justify-between gap-2 px-4 pt-5 pb-2 sm:px-8 sm:pt-6">
          <Link
            href="/"
            className="inline-flex shrink-0 items-center transition-transform duration-150 hover:scale-[1.02]"
          >
            <Logo size="sm" inverted className="sm:hidden" />
            <Logo size="md" inverted className="hidden sm:inline-flex" />
          </Link>

          <nav aria-label="Navigation principale" className="hidden items-center gap-7 lg:flex">
            {HERO_NAV_LINKS.map((item) => (
              <Link
                key={item.label}
                href={item.href === '/accueil' ? orderEntryHref : item.href}
                className="boro-nav-underline text-sm font-semibold text-white/90 transition-colors hover:text-white"
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="flex shrink-0 items-center gap-2.5">
            <Link
              href={isSignedIn ? '/accueil' : '/connexion?next=/accueil'}
              className="boro-btn-magnetic inline-flex h-10 items-center justify-center whitespace-nowrap rounded-pill border border-white/25 bg-white/10 px-4 text-xs font-bold text-white backdrop-blur-md hover:bg-white/20 sm:h-11 sm:px-5 sm:text-sm"
            >
              {isSignedIn ? shortUserName : 'Se connecter'}
            </Link>

            <button
              type="button"
              aria-label="Ouvrir le menu"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="flex h-10 w-10 items-center justify-center rounded-full border border-white/25 bg-white/10 text-white backdrop-blur-md lg:hidden"
            >
              {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </header>

        {mobileMenuOpen && (
          <div className="relative z-20 mx-4 mt-2 rounded-2xl border border-white/15 bg-[#1C130F]/95 p-3 backdrop-blur-md lg:hidden">
            <nav className="flex flex-col gap-1">
              {HERO_NAV_LINKS.map((item) => (
                <Link
                  key={item.label}
                  href={item.href === '/accueil' ? orderEntryHref : item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-xl px-3.5 py-2.5 text-sm font-semibold text-white/90 hover:bg-white/10"
                >
                  {item.label}
                </Link>
              ))}
            </nav>
          </div>
        )}

        {/* Grille 2 colonnes : promesse à gauche, aperçu téléphone interactif à droite */}
        <div className="relative z-10 mx-auto grid w-full max-w-[1320px] flex-1 grid-cols-1 items-center gap-10 px-4 py-10 sm:px-8 sm:py-14 lg:grid-cols-12">
          <div className="max-w-xl lg:col-span-7">
            <div className="boro-hero-rise mb-4 inline-flex items-center gap-2 rounded-pill border border-white/20 bg-white/10 px-3.5 py-1.5 text-xs font-bold text-white backdrop-blur-md">
              <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
              <span>Grand Abidjan · 21 communes · Dès 1 000 FCFA</span>
            </div>

            <h1 className="boro-hero-rise-1 text-4xl font-extrabold leading-[1.06] tracking-[-0.03em] text-white sm:text-5xl lg:text-[58px]">
              Livraison rapide et
              <br />
              <span className="text-[#FF7843]">précise à Abidjan</span>
            </h1>

            <p className="boro-hero-rise-2 mt-4 max-w-lg text-sm font-medium leading-relaxed text-white/80 sm:text-lg">
              Prix fixe garanti dès 1 000 FCFA (5 km inclus en moto), suivi GPS en direct et
              remise sécurisée par photo + code PIN à 4 chiffres.
            </p>

            <div className="boro-hero-rise-3 mt-7 flex flex-wrap items-center gap-3">
              <Link
                href={orderEntryHref}
                className="boro-btn-magnetic inline-flex min-h-[54px] items-center justify-center gap-2.5 rounded-pill bg-[#F05A28] px-7 py-3.5 text-base font-extrabold text-white shadow-[0_14px_34px_rgba(240,90,40,0.45)] hover:bg-[#DD4B1B]"
              >
                <span>Commander maintenant</span>
                <ArrowRight className="h-5 w-5" />
              </Link>
              <Link
                href="/inscription?next=/accueil"
                className="boro-btn-magnetic inline-flex min-h-[54px] items-center justify-center rounded-pill border border-white/25 bg-white/10 px-6 py-3.5 text-base font-bold text-white backdrop-blur-md hover:bg-white/20"
              >
                Créer un compte
              </Link>
            </div>

            <div className="boro-hero-rise-3 mt-8 flex flex-wrap items-center gap-x-5 gap-y-2.5 text-xs font-semibold text-white/80 sm:text-sm">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-[#FF8659]" />
                <span>Moto 1 000 FCFA (5 km inclus)</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Wallet className="h-4 w-4 text-[#FF8659]" />
                <span>Wave · OM · MTN · Moov · Espèces</span>
              </span>
            </div>
          </div>

          {/* Colonne droite : Aperçu smartphone interactif connecté à l'estimateur */}
          <div className="flex justify-center lg:col-span-5">
            <div className="relative w-full max-w-[330px]">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -inset-6 rounded-full bg-[#F05A28]/25 blur-3xl"
              />
              <div className="relative rounded-[38px] border border-white/20 bg-gradient-to-br from-[#3C332E] via-[#1B1512] to-[#342B26] p-2.5 shadow-[0_32px_80px_-20px_rgba(0,0,0,0.75)]">
                <div className="rounded-[30px] bg-[#FAF7F3] p-4 text-ink-950">
                  <div className="mx-auto mb-4 h-1.5 w-16 rounded-full bg-[#1B1512]/80" />

                  <div className="flex items-center justify-between">
                    <span className="rounded-full bg-[#0D7D7C] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                      Nomax · En direct
                    </span>
                    <span className="font-mono text-[11px] font-bold text-ink-500">
                      {liveEstimate.billedKm} km · ~{activeRoute.eta}
                    </span>
                  </div>

                  <p className="mt-3 text-sm font-extrabold text-ink-950">{activeRoute.label}</p>

                  <div className="mt-3 flex items-center gap-3 rounded-2xl border border-[#E5E0D8] bg-white p-3">
                    <VehicleIllustration type={selectedVehicle} className="h-11 w-14 shrink-0" />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-extrabold text-ink-950">
                        {VEHICLE_META[selectedVehicle].label}
                      </p>
                      <p className="text-[11px] text-ink-500">
                        Max {VEHICLE_META[selectedVehicle].maxWeightKg} kg · Suivi GPS + PIN
                      </p>
                    </div>
                  </div>

                  <div className="mt-3 rounded-2xl bg-[#16100D] p-3.5 text-white">
                    <div className="flex items-center justify-between text-[11px] text-white/70">
                      <span>Prix fixe affiché</span>
                      <span className="font-semibold text-emerald-400">Garanti</span>
                    </div>
                    <p className="mt-1 font-mono text-2xl font-extrabold text-white">
                      {formatFcfa(liveEstimate.totalFcfa)}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={handleBookSimulatedRoute}
                    className="mt-3 flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl bg-[#F05A28] px-4 text-xs font-extrabold text-white transition hover:bg-[#DD4B1B]"
                  >
                    <span>Lancer cette livraison</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-[1320px] px-3 sm:px-6">
        {/* BARRE REPÈRES CLÉS RÉELS */}
        <section
          aria-label="Repères Nomax Abidjan"
          className="relative z-20 -mt-9 rounded-2xl border border-[#E5E0D8] bg-white px-4 py-4 text-ink-950 shadow-elevated sm:px-10 sm:py-5"
        >
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4 lg:gap-0 lg:divide-x lg:divide-[#ECE7E0]">
            {HERO_PILLARS.map((pillar) => (
              <div
                key={pillar.line1}
                className="flex items-center justify-center gap-2.5 px-1 sm:gap-3.5 lg:px-6"
              >
                <span className="font-mono text-xl font-extrabold tracking-tight text-[#1B1512] sm:text-2xl">
                  {pillar.value}
                </span>
                <span className="text-[11px] font-semibold leading-snug text-ink-500 sm:text-xs">
                  {pillar.line1}
                  <br />
                  {pillar.line2}
                </span>
              </div>
            ))}
          </div>
        </section>

        {/* ================================================================= */}
        {/* COMMENT ENVOYER UN COLIS (3 ÉTAPES CLAIRES)                       */}
        {/* ================================================================= */}
        <section className="mx-auto max-w-[1160px] py-10 sm:py-16">
          <FadeInView className="mx-auto max-w-2xl text-center">
            <h2 className="text-2xl font-extrabold tracking-tight text-[#1B2A4E] sm:text-4xl">
              Comment envoyer un colis avec Nomax
            </h2>
            <p className="mt-2 text-sm text-ink-500 sm:text-base">
              Trois étapes simples pour expédier un colis partout à Abidjan, sans négociation.
            </p>
          </FadeInView>

          <div className="mt-7 grid grid-cols-1 gap-4 sm:mt-9 sm:gap-5 md:grid-cols-3">
            {HOW_IT_WORKS.map((item) => {
              const Icon = item.icon;
              return (
                <FadeInView key={item.step}>
                  <div className="boro-card-lift flex h-full flex-col justify-between rounded-2xl border border-[#E5E0D8] bg-white p-5 shadow-card sm:p-6">
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-brand-50 text-brand-500">
                          <Icon className="h-5 w-5" />
                        </span>
                        <span className="font-mono text-2xl font-bold text-ink-200">
                          {item.step}
                        </span>
                      </div>
                      <h3 className="mt-4 text-lg font-extrabold text-ink-950">{item.title}</h3>
                      <p className="mt-2 text-sm leading-relaxed text-ink-500">
                        {item.description}
                      </p>
                    </div>
                    <div className="mt-5 flex items-center gap-2 border-t border-surface-border pt-3.5 text-xs font-bold text-ink-700">
                      <CheckCircle2 className="h-4 w-4 text-status-success-fg" />
                      <span>{item.meta}</span>
                    </div>
                  </div>
                </FadeInView>
              );
            })}
          </div>
        </section>

        {/* ================================================================= */}
        {/* ESTIMATEUR DE PRIX SIMPLE                                         */}
        {/* ================================================================= */}
        <section className="mx-auto max-w-[1160px] pb-12 sm:pb-16">
          <FadeInView>
            <div className="space-y-6 rounded-2xl border border-[#E5E0D8] bg-white p-5 shadow-card sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-xl font-extrabold tracking-tight text-[#1B2A4E] sm:text-2xl">
                    Estimez votre prix avant de commander
                  </h2>
                  <p className="mt-1 text-sm text-ink-500">
                    Moto dès 1 000 FCFA (5 km inclus, puis 50 FCFA/km · −20 % au-delà de 20 km).
                  </p>
                </div>
                <StatusBadge label="Prix fixe garanti" tone="success" />
              </div>

              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                <div className="space-y-2.5">
                  <p className="text-xs font-bold uppercase tracking-wide text-ink-500">
                    1. Exemple de trajet à Abidjan
                  </p>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {QUICK_ROUTES.map((route) => {
                      const isActive = route.id === activeRoute.id;
                      return (
                        <button
                          key={route.id}
                          type="button"
                          onClick={() => setSelectedRouteId(route.id)}
                          className={
                            isActive
                              ? 'flex items-center justify-between rounded-2xl border-2 border-brand-500 bg-brand-50/70 px-4 py-3 text-left text-sm font-bold text-ink-950 shadow-sm transition-all'
                              : 'flex items-center justify-between rounded-2xl border border-[#E5E0D8] bg-[#F6F4F0] px-4 py-3 text-left text-sm font-semibold text-ink-700 transition-all hover:border-ink-200 hover:bg-surface-muted'
                          }
                        >
                          <span className="truncate">{route.label}</span>
                          <span className="ml-2 shrink-0 font-mono text-xs font-bold text-ink-500">
                            {route.distanceMeters / 1000} km
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="space-y-2.5">
                    <p className="text-xs font-bold uppercase tracking-wide text-ink-500">
                      2. Choisissez votre véhicule
                    </p>
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                      {SHOWCASE_VEHICLES.map((vt) => {
                        const isActive = vt === selectedVehicle;
                        const meta = VEHICLE_META[vt];
                        return (
                          <button
                            key={vt}
                            type="button"
                            onClick={() => setSelectedVehicle(vt)}
                            className={
                              isActive
                                ? 'flex flex-col items-center rounded-2xl border-2 border-brand-500 bg-brand-50/60 p-2.5 text-center shadow-sm transition-all'
                                : 'flex flex-col items-center rounded-2xl border border-[#E5E0D8] bg-white p-2.5 text-center transition-all hover:border-ink-200 hover:bg-[#F6F4F0]'
                            }
                          >
                            <VehicleIllustration type={vt} className="h-9 w-12" />
                            <span className="mt-1 text-xs font-extrabold text-ink-950">
                              {meta.label}
                            </span>
                            <span className="font-mono text-[10px] font-medium text-ink-500">
                              Max {meta.maxWeightKg} kg
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-xs font-bold uppercase tracking-wide text-ink-500">
                        3. Frais de priorité (optionnel)
                      </p>
                      <span className="rounded-pill bg-status-success-bg px-2.5 py-0.5 text-[11px] font-bold text-status-success-fg">
                        100 % pour le livreur
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                      {PRIORITY_FEE_OPTIONS.map((boost) => {
                        const isActive = selectedBoost === boost;
                        return (
                          <button
                            key={boost}
                            type="button"
                            onClick={() => setSelectedBoost(boost)}
                            className={
                              isActive
                                ? 'rounded-xl border-2 border-[#121726] bg-[#121726] px-2 py-2 font-mono text-xs font-bold text-white shadow-card transition-all'
                                : 'rounded-xl border border-[#E5E0D8] bg-[#F6F4F0] px-2 py-2 font-mono text-xs font-semibold text-ink-700 transition-all hover:border-brand-300'
                            }
                          >
                            {boost === 0 ? 'Standard' : `+${formatFcfa(boost)}`}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-[#121726] p-5 text-white">
                <div>
                  <p className="text-xs font-medium text-white/70">
                    Prix fixe garanti · {VEHICLE_META[selectedVehicle].label} (
                    <span className="font-mono">{liveEstimate.billedKm} km</span> · ~
                    <span className="font-mono">{activeRoute.eta}</span>)
                  </p>
                  <div className="mt-1 flex flex-wrap items-baseline gap-3">
                    <PriceTag
                      amountFcfa={liveEstimate.totalFcfa}
                      size="xl"
                      className="font-mono text-white"
                    />
                    <span className="font-mono text-xs text-white/60">
                      {liveEstimate.driverBoostFcfa > 0
                        ? `Base ${formatFcfa(liveEstimate.serviceTotalFcfa)} + ${formatFcfa(liveEstimate.driverBoostFcfa)} bonus livreur`
                        : liveEstimate.extraKm === 0
                          ? `Forfait de base (${DEFAULT_PRICING[selectedVehicle].includedKm} km inclus)`
                          : `Base ${formatFcfa(liveEstimate.baseFcfa)} + ${liveEstimate.extraKm} km sup.`}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleBookSimulatedRoute}
                  className="boro-btn-magnetic inline-flex min-h-[48px] items-center gap-2 rounded-pill bg-[#F2541B] px-6 py-2.5 text-sm font-extrabold text-white shadow-cta hover:bg-[#E04610]"
                >
                  <span>Commander ce trajet</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </FadeInView>
        </section>

        {/* ================================================================= */}
        {/* FOOTER SOBRE                                                      */}
        {/* ================================================================= */}
        <footer className="rounded-[24px] bg-[#121726] px-6 py-8 text-white sm:px-10 sm:py-10">
          <div className="mx-auto flex max-w-[1160px] flex-wrap items-center justify-between gap-6">
            <div className="space-y-2">
              <Logo size="sm" inverted />
              <p className="text-xs text-white/60">
                Plateforme 100 % livraison de colis à Abidjan (Côte d&apos;Ivoire).
              </p>
            </div>

            <nav
              aria-label="Liens pied de page"
              className="flex flex-wrap items-center gap-5 text-sm text-white/80"
            >
              <Link href={orderEntryHref} className="hover:text-brand-400">
                Commander un colis
              </Link>
              <Link href="/vehicule" className="hover:text-brand-400">
                Tarifs &amp; Véhicules
              </Link>
              <Link href="/historique" className="hover:text-brand-400">
                Mes courses
              </Link>
              <Link href="/aide" className="hover:text-brand-400">
                Aide &amp; WhatsApp
              </Link>
            </nav>
          </div>

          <div className="mx-auto mt-6 flex max-w-[1160px] flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-5 text-xs text-white/50">
            <p>© {new Date().getFullYear()} Nomax Côte d&apos;Ivoire — Tous droits réservés.</p>
            <p>100 % livraison de colis · Abidjan (+225)</p>
          </div>
        </footer>
      </div>
    </div>
  );
}
