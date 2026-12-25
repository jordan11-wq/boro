'use client';

import {
  DEFAULT_PRICING,
  DRIVER_BOOST_OPTIONS,
  VEHICLE_META,
  computeOrderPrice,
  formatFcfa,
  type FixedPriceVehicleType,
} from '@boro/core';
import { Logo, MotoIcon, PriceTag, StatusBadge, VehicleIllustration } from '@boro/ui';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  MapPin,
  Menu,
  MoreVertical,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';

import { useClientSession } from '@/components/ClientAuthGate';
import { AnimatedCounter, FadeInView } from '@/components/MotionPrimitives';
import { useOrderDraftStore } from '@/stores/useOrderDraftStore';

/**
 * Emplacement prêt pour la photo de fond (personne / coursier) dès qu'elle sera ajoutée dans `public/`.
 * Exemple : '/images/hero-boro.jpg'
 */
const HERO_BG_IMAGE_URL: string | null = null;

const HERO_NAV_LINKS = [
  { label: 'Accueil', href: '/' },
  { label: 'Commander', href: '/accueil' },
  { label: 'Tarifs & Véhicules', href: '/vehicule' },
  { label: 'Mes courses', href: '/historique' },
] as const;

const HERO_STATS = [
  { target: 200, prefix: '+', suffix: '', line1: 'boutiques', line2: 'partenaires' },
  { target: 1000, prefix: '+', suffix: '', line1: 'clients actifs', line2: 'à Abidjan' },
  { target: 98, prefix: '', suffix: ' %', line1: 'colis livrés', line2: "à l'heure" },
  { target: 500, prefix: '+', suffix: '', line1: 'livraisons', line2: 'chaque jour' },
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

const SHOWCASE_VEHICLES: readonly FixedPriceVehicleType[] = [
  'moto',
  'tricycle',
  'voiture',
  'bachee',
];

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
      'Choisissez votre véhicule dès 1 000 FCFA (5 km inclus). Votre commande est envoyée aux livreurs indépendants les plus proches.',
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

const LIVE_PREVIEW_STEPS = [
  { label: 'Livreur en route', eta: '12 min', route: 'Yopougon Siporex → Niangon Nord' },
  { label: 'Colis récupéré', eta: '8 min', route: 'Passage Carrefour Siporex' },
  { label: 'Arrivée imminente', eta: '3 min', route: 'Niangon Nord · Code SMS prêt' },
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
  const [livePreviewIdx, setLivePreviewIdx] = useState(0);

  const [selectedRouteId, setSelectedRouteId] = useState<string>(QUICK_ROUTES[0].id);
  const [selectedVehicle, setSelectedVehicle] = useState<FixedPriceVehicleType>('moto');
  const [selectedBoost, setSelectedBoost] = useState<number>(0);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 56);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Animation douce du statut temps réel dans l'aperçu Hero (mobile & web)
  useEffect(() => {
    const timer = setInterval(() => {
      setLivePreviewIdx((i) => (i + 1) % LIVE_PREVIEW_STEPS.length);
    }, 3200);
    return () => clearInterval(timer);
  }, []);

  const activeRoute = QUICK_ROUTES.find((r) => r.id === selectedRouteId) ?? QUICK_ROUTES[0];
  const liveStep = LIVE_PREVIEW_STEPS[livePreviewIdx] ?? LIVE_PREVIEW_STEPS[0];

  const liveEstimate = computeOrderPrice({
    vehicleType: selectedVehicle,
    distanceMeters: activeRoute.distanceMeters,
    options: { driverBoostFcfa: selectedBoost },
    at: new Date('2026-12-11T14:00:00Z'),
  });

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

      <div className="mx-auto max-w-[1380px] px-2.5 py-2.5 sm:px-5 sm:py-4">
        {/* ================================================================= */}
        {/* PREMIÈRE VUE COMPACTE, CONTRASTÉE & ANIMÉE (MOBILE + DESKTOP)     */}
        {/* ================================================================= */}
        <div className="flex flex-col gap-2.5 sm:gap-3.5 lg:h-[calc(100vh-32px)] lg:max-h-[840px] lg:min-h-[640px]">
          <section className="relative flex min-h-0 flex-1 flex-col justify-between overflow-hidden rounded-[24px] bg-[#121726] text-white shadow-[0_24px_60px_rgba(18,23,38,0.28)] sm:rounded-[28px]">
            {/* Emplacement image photo plein cadre (prêt dès réception de la photo) */}
            {HERO_BG_IMAGE_URL && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-cover bg-center opacity-45"
                style={{ backgroundImage: `url(${HERO_BG_IMAGE_URL})` }}
              />
            )}

            {/* Fond contrasté bleu nuit + lueur orange Nomax animée (lisibilité maximale) */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#121726]/95 via-[#181F33]/88 to-[#1F181B]/95"
            />
            <div
              aria-hidden="true"
              className="boro-glow-drift pointer-events-none absolute -top-20 left-1/2 h-[320px] w-[580px] -translate-x-1/2 rounded-full bg-[#F2541B] blur-[110px]"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-24 right-[-60px] h-[280px] w-[340px] rounded-full bg-[#F2541B]/25 blur-[95px]"
            />

            {/* Barre de navigation intégrée (toujours sur 1 seule ligne sur mobile) */}
            <header className="relative z-20 flex items-center justify-between gap-2 px-4 pt-4 pb-1 sm:px-8 sm:pt-5">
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
                    className="boro-nav-underline text-sm font-semibold text-white/85 transition-colors hover:text-white"
                  >
                    {item.label}
                  </Link>
                ))}
              </nav>

              <div className="flex shrink-0 items-center gap-2">
                <Link
                  href={isSignedIn ? '/accueil' : '/connexion?next=/accueil'}
                  className="boro-btn-magnetic inline-flex h-9 items-center justify-center whitespace-nowrap rounded-pill border border-white/20 bg-white/10 px-3.5 text-xs font-bold text-white backdrop-blur-sm hover:bg-white/20 sm:h-10 sm:px-5 sm:text-sm"
                >
                  {isSignedIn ? shortUserName : 'Se connecter'}
                </Link>

                <button
                  type="button"
                  aria-label="Ouvrir le menu"
                  onClick={() => setMobileMenuOpen((v) => !v)}
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white lg:hidden"
                >
                  {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
                </button>
              </div>
            </header>

            {mobileMenuOpen && (
              <div className="relative z-20 mx-4 mt-2 rounded-2xl border border-white/15 bg-[#0D111D]/95 p-3 backdrop-blur-md lg:hidden">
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

            {/* Contenu central Hero — compact sur mobile, aéré sur desktop */}
            <div className="relative z-10 mx-auto max-w-3xl px-4 pt-3 text-center sm:px-8 sm:pt-2">
              <div className="boro-hero-rise mb-2.5 inline-flex items-center gap-2 rounded-pill border border-[#F2541B]/45 bg-[#F2541B]/15 px-3 py-1 text-[11px] font-bold text-[#FF9B70] sm:mb-3 sm:px-3.5 sm:text-xs">
                <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
                <span>Abidjan · Livraison de colis dès 1 000 FCFA</span>
              </div>

              <h1 className="boro-hero-rise-1 text-[28px] font-extrabold leading-[1.08] tracking-[-0.03em] text-white sm:text-5xl lg:text-[54px]">
                Livraison rapide et
                <br />
                <span className="text-[#FF7843]">précise à Abidjan</span>
              </h1>

              <p className="boro-hero-rise-2 mx-auto mt-2.5 max-w-xl text-xs font-medium leading-relaxed text-white/80 sm:mt-3.5 sm:text-base">
                Prix fixe garanti dès 1 000 FCFA (5 km inclus), suivi GPS en direct et remise
                sécurisée par code SMS à 4 chiffres.
              </p>

              {/* Boutons d'action : côte à côte compacts sur mobile, généreux sur desktop */}
              <div className="boro-hero-rise-3 mt-4 flex flex-wrap items-center justify-center gap-2.5 sm:mt-5 sm:gap-3">
                <Link
                  href={orderEntryHref}
                  className="boro-btn-magnetic inline-flex min-h-[46px] items-center justify-center gap-2 rounded-pill bg-[#F2541B] px-5 py-2.5 text-sm font-extrabold text-white shadow-[0_12px_28px_rgba(242,84,27,0.42)] hover:bg-[#E04610] sm:min-h-[52px] sm:px-7 sm:text-base"
                >
                  <span>Commander maintenant</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/inscription?next=/accueil"
                  className="boro-btn-magnetic inline-flex min-h-[46px] items-center justify-center rounded-pill border border-white/30 bg-white/10 px-5 py-2.5 text-sm font-bold text-white backdrop-blur-sm hover:bg-white/20 sm:min-h-[52px] sm:px-7 sm:text-base"
                >
                  Créer un compte
                </Link>
              </div>
            </div>

            {/* =============================================================== */}
            {/* APERÇU MOBILE COMPACT & ANIMÉ (< 640px) — zéro débordement !    */}
            {/* =============================================================== */}
            <div className="relative z-10 mx-auto mt-4 mb-4 w-full max-w-[330px] px-3 sm:hidden">
              <div className="boro-float-mobile overflow-hidden rounded-2xl border border-white/15 bg-white text-left text-ink-950 shadow-[0_18px_40px_rgba(0,0,0,0.45)]">
                <div className="flex items-center justify-between bg-[#F2541B] px-3.5 py-2 text-white">
                  <span className="flex items-center gap-1.5 text-[11px] font-extrabold">
                    <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-300" />
                    {liveStep.label}
                  </span>
                  <span className="rounded-pill bg-white/20 px-2 py-0.5 font-mono text-[10px] font-bold">
                    {liveStep.eta}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-3 px-3.5 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-xs font-extrabold text-ink-950">{liveStep.route}</p>
                    <p className="mt-0.5 text-[11px] text-ink-500">Moto · 5 km inclus · Prix fixe</p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="font-mono text-sm font-extrabold text-[#F2541B]">1 000 FCFA</p>
                    <p className="text-[10px] font-semibold text-emerald-700">GPS actif</p>
                  </div>
                </div>
              </div>
            </div>

            {/* =============================================================== */}
            {/* APERÇU DOUBLE TÉLÉPHONE ANIMÉ (TABLET & DESKTOP >= 640px)       */}
            {/* =============================================================== */}
            <div className="relative z-10 mx-auto mt-5 hidden max-w-2xl items-end justify-center px-3 sm:flex">
              {/* Téléphone gauche : Commande Colis (flottement lent 60fps) */}
              <div className="boro-float-left relative z-10 -mr-3 w-[244px] translate-y-4 overflow-hidden rounded-t-[28px] border-[5px] border-b-0 border-[#262E45] bg-[#141822] shadow-[0_24px_60px_rgba(0,0,0,0.5)]">
                <div className="flex items-center justify-between px-4 pt-2 pb-1.5 font-mono text-[10px] font-bold text-white/90">
                  <span>14:27</span>
                  <span className="h-3 w-14 rounded-full bg-black" />
                  <span>5G · 94%</span>
                </div>

                <Link
                  href={orderEntryHref}
                  className="flex items-center gap-1.5 px-3 pb-2 transition-opacity hover:opacity-90"
                >
                  <div className="flex flex-1 items-center gap-1.5 rounded-xl bg-white/10 px-2.5 py-1.5 text-[10px] text-white/80">
                    <Search className="h-3 w-3 shrink-0" />
                    <span className="truncate">Choisir départ &amp; arrivée…</span>
                  </div>
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-[#F2541B] text-white">
                    <SlidersHorizontal className="h-3.5 w-3.5" />
                  </span>
                </Link>

                <div className="bg-white px-3 pt-2 pb-5 text-left text-ink-950">
                  <Link
                    href={orderEntryHref}
                    className="flex items-center justify-between gap-2 rounded-2xl bg-[#F2541B] p-2.5 text-white shadow-sm transition hover:bg-[#E04610]"
                  >
                    <div className="min-w-0">
                      <p className="text-[11px] font-extrabold leading-tight">
                        Livraison Moto
                        <br />
                        dès 1 000 FCFA
                      </p>
                      <span className="mt-1 inline-block rounded-pill bg-white px-2 py-0.5 text-[9px] font-extrabold text-[#F2541B]">
                        5 km inclus
                      </span>
                    </div>
                    <div className="rounded-xl bg-white p-1">
                      <VehicleIllustration type="moto" className="h-8 w-11" />
                    </div>
                  </Link>

                  <div className="mt-2 grid grid-cols-2 gap-2 text-center">
                    <Link
                      href={orderEntryHref}
                      className="flex flex-col items-center rounded-xl border border-brand-200 bg-brand-50/50 p-2 transition hover:border-brand-500"
                    >
                      <VehicleIllustration type="moto" className="h-7 w-10" />
                      <span className="mt-1 text-[10px] font-extrabold text-ink-950">Moto</span>
                      <span className="font-mono text-[9px] font-bold text-brand-600">
                        1 000 FCFA
                      </span>
                    </Link>
                    <Link
                      href={orderEntryHref}
                      className="flex flex-col items-center rounded-xl border border-surface-border bg-surface-subtle p-2 transition hover:border-brand-300"
                    >
                      <VehicleIllustration type="tricycle" className="h-7 w-10" />
                      <span className="mt-1 text-[10px] font-extrabold text-ink-950">Tricycle</span>
                      <span className="font-mono text-[9px] font-bold text-ink-500">
                        2 750 FCFA
                      </span>
                    </Link>
                  </div>
                </div>
              </div>

              {/* Téléphone droit : Suivi GPS animé (flottement décalé + tracé animé + radar) */}
              <div className="boro-float-right relative z-20 -ml-3 w-[244px] translate-y-3 overflow-hidden rounded-t-[28px] border-[5px] border-b-0 border-[#262E45] bg-white shadow-[0_28px_65px_rgba(0,0,0,0.5)]">
                <div className="flex items-center justify-between px-4 pt-2 pb-1 font-mono text-[10px] font-bold text-ink-950">
                  <span>14:27</span>
                  <span className="h-3 w-14 rounded-full bg-ink-950" />
                  <span>4G · 94%</span>
                </div>

                <div className="flex items-center justify-between border-b border-surface-border px-3 py-1.5 text-ink-950">
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span className="text-[11px] font-extrabold">Suivi en direct</span>
                  <MoreVertical className="h-3.5 w-3.5 text-ink-500" />
                </div>

                <div className="relative h-[182px] bg-[#EEF1F5]">
                  <svg viewBox="0 0 280 210" className="h-full w-full" aria-hidden="true">
                    <rect width="280" height="210" fill="#EEF1F5" />
                    <path d="M0 116 Q125 98 280 124 L280 152 Q135 166 0 144 Z" fill="#D5E4F2" />
                    <g stroke="#DFE4EC" strokeWidth="2" fill="none">
                      <path d="M15 30 L265 18" />
                      <path d="M20 75 L265 62" />
                      <path d="M55 0 L68 210" />
                      <path d="M225 0 L212 210" />
                    </g>
                    <g stroke="#FFFFFF" strokeWidth="6.5" strokeLinecap="round" fill="none">
                      <path d="M-10 48 L290 32" />
                      <path d="M-10 92 L290 78" />
                      <path d="M-10 172 L290 162" />
                      <path d="M98 -10 L118 220" />
                      <path d="M175 -10 L162 220" />
                    </g>
                    <text x="16" y="34" fill="#6B7280" fontSize="9" fontWeight="800">
                      YOPOUGON
                    </text>
                    <text x="195" y="70" fill="#6B7280" fontSize="9" fontWeight="800">
                      ADJAMÉ
                    </text>
                    <text x="16" y="162" fill="#6B7280" fontSize="9" fontWeight="800">
                      NIANGON
                    </text>
                    <path
                      d="M116 172 C112 135, 118 112, 134 86 C146 66, 154 52, 162 34"
                      fill="none"
                      stroke="#F2541B"
                      strokeOpacity="0.22"
                      strokeWidth="10"
                      strokeLinecap="round"
                    />
                    <path
                      d="M116 172 C112 135, 118 112, 134 86 C146 66, 154 52, 162 34"
                      fill="none"
                      stroke="#F2541B"
                      strokeWidth="3.8"
                      strokeLinecap="round"
                      className="boro-route-flow"
                    />
                    <circle cx="162" cy="34" r="5" fill="#121726" stroke="#FFFFFF" strokeWidth="2" />
                  </svg>

                  {/* Point livreur avec onde radar animée */}
                  <div className="absolute left-[46%] top-[44%] -translate-x-1/2 -translate-y-1/2">
                    <span className="boro-radar-ping absolute inset-0 rounded-full bg-[#F2541B]" />
                    <span className="relative flex h-9 w-9 items-center justify-center rounded-full border-[3px] border-white bg-[#F2541B] text-white shadow-cta">
                      <MotoIcon className="h-4 w-4" />
                    </span>
                  </div>

                  <div className="absolute inset-x-2.5 bottom-2.5 rounded-xl bg-white/95 px-2.5 py-2 text-left shadow-elevated backdrop-blur">
                    <div className="flex items-center justify-between text-[10px]">
                      <span className="font-extrabold text-ink-950">{liveStep.label}</span>
                      <span className="font-mono font-extrabold text-[#F2541B]">
                        {liveStep.eta}
                      </span>
                    </div>
                    <p className="truncate text-[9px] text-ink-500">{liveStep.route}</p>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* BARRE CHIFFRES CLÉS COMPACTE */}
          <section
            aria-label="Chiffres clés Nomax Abidjan"
            className="shrink-0 rounded-2xl border border-[#E5E0D8] bg-white px-4 py-3.5 text-ink-950 shadow-card sm:px-10 sm:py-4"
          >
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-0 lg:divide-x lg:divide-[#ECE7E0]">
              {HERO_STATS.map((stat) => (
                <div
                  key={stat.line1}
                  className="flex items-center justify-center gap-2.5 px-1 sm:gap-3.5 lg:px-6"
                >
                  <AnimatedCounter
                    target={stat.target}
                    prefix={stat.prefix}
                    suffix={stat.suffix}
                    className="font-mono text-xl font-extrabold tracking-tight text-[#1B2A4E] tabular-nums sm:text-3xl"
                  />
                  <span className="text-[11px] font-semibold leading-snug text-ink-500 sm:text-xs">
                    {stat.line1}
                    <br />
                    {stat.line2}
                  </span>
                </div>
              ))}
            </div>
          </section>
        </div>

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
                    Base Moto 1 000 FCFA (5 km inclus), puis +50 FCFA/km arrondi à la centaine.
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
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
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
                        3. Arranger le livreur (optionnel)
                      </p>
                      <span className="rounded-pill bg-status-success-bg px-2.5 py-0.5 text-[11px] font-bold text-status-success-fg">
                        100 % pour le livreur
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                      {DRIVER_BOOST_OPTIONS.map((boost) => {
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
                            {boost === 0 ? 'Tarif de base' : `+${formatFcfa(boost)}`}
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
