'use client';

import { computeQuote, formatFcfa, VEHICLE_META, type VehicleType } from '@boro/core';
import {
  CheckCircle2,
  MapPin,
  Navigation,
  Package,
  ShieldCheck,
  Signal,
  Wifi,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { useEffect, useMemo, useRef, useState } from 'react';

interface PhoneScenario {
  id: string;
  pickup: string;
  dropoff: string;
  distanceMeters: number;
  etaMin: number;
  vehicle: VehicleType;
  parcelLabel: string;
  pinCode: string;
  driverName: string;
  pickupDistanceLabel: string;
}

const SCENARIOS: readonly PhoneScenario[] = [
  {
    id: 'cocody-plateau',
    pickup: 'Cocody · Angré 8e Tranche',
    dropoff: 'Plateau · Av. Franchet d’Esperey',
    distanceMeters: 6200,
    etaMin: 18,
    vehicle: 'moto',
    parcelLabel: 'Dossier urgent & clés',
    pinCode: '4829',
    driverName: 'Kouadio B. · Moto',
    pickupDistanceLabel: 'À 400 m',
  },
  {
    id: 'yopougon-marcory',
    pickup: 'Yopougon · Carrefour Siporex',
    dropoff: 'Marcory · Zone 4C',
    distanceMeters: 14200,
    etaMin: 34,
    vehicle: 'tricycle',
    parcelLabel: '4 cartons vêtements',
    pinCode: '7193',
    driverName: 'Koné I. · Tricycle',
    pickupDistanceLabel: 'À 650 m',
  },
  {
    id: 'abobo-bingerville',
    pickup: 'Abobo · Gare Samaké',
    dropoff: 'Bingerville · Cité Feh Kessé',
    distanceMeters: 18600,
    etaMin: 42,
    vehicle: 'bachee',
    parcelLabel: 'Électroménager emballé',
    pinCode: '3054',
    driverName: 'Traoré M. · Bâchée',
    pickupDistanceLabel: 'À 900 m',
  },
  {
    id: 'treichville-bassam',
    pickup: 'Treichville · Avenue 12',
    dropoff: 'Grand-Bassam · Quartier France',
    distanceMeters: 28000,
    etaMin: 48,
    vehicle: 'fourgonnette',
    parcelLabel: 'Stock colis boutique',
    pinCode: '9416',
    driverName: 'Diallo A. · Fourgonnette',
    pickupDistanceLabel: 'À 1,1 km',
  },
];

const REFERENCE_DATE = new Date('2026-12-26T14:00:00Z');

export interface RealisticPhoneFrameProps {
  children: ReactNode;
  className?: string;
}

/**
 * Coque smartphone 2D réaliste (vue de face plate, zéro 3D, zéro ombre grise) :
 * - Rail métallique titane/graphite fin + vrais boutons physiques latéraux (volume + power)
 * - Dynamic Island avec lentille optique discrète + barre système + barre d'accueil
 */
export function RealisticPhoneFrame({ children, className = '' }: RealisticPhoneFrameProps) {
  return (
    <div className={`relative select-none ${className}`}>
      {/* Boutons latéraux gauche (silence + volume haut/bas) */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -left-[2.5px] top-[15%] h-[5%] w-[2.5px] rounded-l-sm bg-[#334155]"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -left-[2.5px] top-[23%] h-[8.5%] w-[2.5px] rounded-l-sm bg-[#334155]"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -left-[2.5px] top-[34%] h-[8.5%] w-[2.5px] rounded-l-sm bg-[#334155]"
      />
      {/* Bouton latéral droit (alimentation) */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -right-[2.5px] top-[26%] h-[11%] w-[2.5px] rounded-r-sm bg-[#334155]"
      />

      {/* Corps métallique plat 2D (aucune ombre grise autour) */}
      <div className="phone-frame">
        <div className="phone-screen">{children}</div>
      </div>
    </div>
  );
}

function PhoneStatusBar() {
  return (
    <div className="flex items-center justify-between px-[5.5cqw] pt-[3.2cqw] pb-[1.4cqw] text-[3cqw] font-bold text-[#0F172A]">
      <span>9:41</span>
      {/* Dynamic Island avec lentille caméra réaliste */}
      <div className="flex h-[4.4cqw] w-[26cqw] items-center justify-end rounded-full bg-[#090D16] px-[2.2cqw]">
        <span className="h-[2cqw] w-[2cqw] rounded-full bg-[#1E3A5F] ring-[0.6cqw] ring-[#1E293B]" />
      </div>
      <div className="flex items-center gap-[1.3cqw]">
        <Signal className="h-[3cqw] w-[3cqw]" />
        <Wifi className="h-[3cqw] w-[3cqw]" />
        <span className="inline-flex h-[2.6cqw] w-[5.2cqw] items-center rounded-[0.8cqw] border border-[#0F172A] p-[0.35cqw]">
          <span className="block h-full w-[84%] rounded-[0.35cqw] bg-[#0F172A]" />
        </span>
      </div>
    </div>
  );
}

/**
 * Mini-carte vectorielle 2D réaliste d'Abidjan avec itinéraire animé et point livreur en mouvement.
 */
function LiveAbidjanMiniMap({ variant }: { variant: 'client' | 'driver' }) {
  return (
    <div className="relative h-[30cqw] w-full overflow-hidden rounded-[4cqw] border border-[#DCE5F0] bg-[#EEF4FB]">
      <svg
        viewBox="0 0 220 110"
        className="h-full w-full"
        aria-hidden="true"
        preserveAspectRatio="xMidYMid slice"
      >
        {/* Lagune Ébrié */}
        <path
          d="M-10 74 Q 55 62, 115 76 T 230 68 L 230 98 Q 165 106, 108 94 T -10 100 Z"
          fill="#CBE2FA"
        />
        {/* Parcs / espaces verts Cocody-Banco */}
        <rect x="14" y="10" width="44" height="24" rx="8" fill="#DCFCE7" opacity="0.85" />
        <rect x="148" y="14" width="52" height="22" rx="8" fill="#DCFCE7" opacity="0.7" />
        {/* Réseau routier principal d'Abidjan */}
        <g stroke="#FFFFFF" strokeWidth="3.2" fill="none" strokeLinecap="round">
          <path d="M0 32 L220 26" />
          <path d="M0 54 L220 50" />
          <path d="M58 0 L52 110" />
          <path d="M126 0 L132 110" />
          <path d="M180 0 L174 110" />
        </g>
        <g stroke="#CBD5E1" strokeWidth="1" fill="none">
          <path d="M0 32 L220 26" />
          <path d="M0 54 L220 50" />
          <path d="M58 0 L52 110" />
          <path d="M126 0 L132 110" />
        </g>

        {/* Itinéraire tracé en temps réel */}
        <path
          d={
            variant === 'client'
              ? 'M 36 28 C 72 28, 92 48, 128 50 C 154 52, 166 72, 184 82'
              : 'M 42 82 C 74 74, 100 54, 130 48 C 154 44, 170 32, 186 28'
          }
          fill="none"
          stroke={variant === 'client' ? '#1D4ED8' : '#F05A28'}
          strokeWidth="3.4"
          strokeLinecap="round"
          strokeDasharray="6 5"
          className="phone-route-dash"
        />

        {/* Point de départ */}
        <circle
          cx={variant === 'client' ? 36 : 42}
          cy={variant === 'client' ? 28 : 82}
          r="5.5"
          fill="#FFFFFF"
          stroke="#1D4ED8"
          strokeWidth="2.8"
        />

        {/* Point d'arrivée */}
        <circle
          cx={variant === 'client' ? 184 : 186}
          cy={variant === 'client' ? 82 : 28}
          r="6"
          fill="#F05A28"
          stroke="#FFFFFF"
          strokeWidth="2.2"
        />

        {/* Livreur en mouvement sur la carte (halo pulsant) */}
        <g className="phone-map-courier">
          <circle cx="112" cy="49" r="10" fill="#F05A28" opacity="0.22" />
          <circle cx="112" cy="49" r="5" fill="#F05A28" stroke="#FFFFFF" strokeWidth="2" />
        </g>
      </svg>

      {/* Pastille statut carte */}
      <div className="absolute left-[2.5cqw] top-[2.5cqw] inline-flex items-center gap-[1.4cqw] rounded-full bg-white/95 px-[2.6cqw] py-[0.9cqw] text-[2.7cqw] font-bold text-[#0F172A]">
        <span className="h-[1.8cqw] w-[1.8cqw] rounded-full bg-emerald-500" />
        <span>{variant === 'client' ? 'GPS en direct' : 'Trajet optimal'}</span>
      </div>
    </div>
  );
}

function SenderScreen({
  scenario,
  totalFcfa,
  kmLabel,
}: {
  scenario: PhoneScenario;
  totalFcfa: number;
  kmLabel: string;
}) {
  return (
    <div className="flex h-full flex-col justify-between bg-white text-[#0F172A]">
      <div>
        <PhoneStatusBar />
        <div className="space-y-[2.6cqw] px-[5cqw] pt-[1.5cqw]">
          <div className="flex items-center justify-between">
            <span className="rounded-full bg-[#1D4ED8] px-[2.8cqw] py-[0.8cqw] text-[2.9cqw] font-bold uppercase tracking-wider text-white">
              App Client
            </span>
            <span className="font-mono text-[3cqw] font-bold text-[#475569]">
              {kmLabel} · ~{scenario.etaMin} min
            </span>
          </div>

          <LiveAbidjanMiniMap variant="client" />

          {/* Trajet */}
          <div className="space-y-[2cqw] rounded-[3.6cqw] border border-[#E2E8F0] bg-[#F8FAFC] p-[3cqw]">
            <div className="flex items-start gap-[2cqw]">
              <span className="mt-[1.1cqw] h-[2.2cqw] w-[2.2cqw] shrink-0 rounded-full bg-[#1D4ED8]" />
              <div className="min-w-0">
                <p className="text-[2.5cqw] font-bold uppercase text-[#64748B]">Ramassage</p>
                <p className="truncate text-[3.3cqw] font-bold text-[#0F172A]">{scenario.pickup}</p>
              </div>
            </div>
            <div className="flex items-start gap-[2cqw]">
              <MapPin className="mt-[0.5cqw] h-[2.9cqw] w-[2.9cqw] shrink-0 text-[#F05A28]" />
              <div className="min-w-0">
                <p className="text-[2.5cqw] font-bold uppercase text-[#64748B]">Livraison</p>
                <p className="truncate text-[3.3cqw] font-bold text-[#0F172A]">{scenario.dropoff}</p>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between rounded-[3.2cqw] bg-[#EFF6FF] px-[3cqw] py-[2cqw]">
            <span className="flex min-w-0 items-center gap-[1.6cqw] truncate text-[3cqw] font-semibold text-[#0F172A]">
              <Package className="h-[3.3cqw] w-[3.3cqw] shrink-0 text-[#1D4ED8]" />
              <span className="truncate">
                {VEHICLE_META[scenario.vehicle].label} · {scenario.parcelLabel}
              </span>
            </span>
            <span className="ml-1 shrink-0 font-mono text-[2.9cqw] font-extrabold text-[#1D4ED8]">
              PIN {scenario.pinCode}
            </span>
          </div>
        </div>
      </div>

      {/* Pied d'écran client */}
      <div className="px-[5cqw] pb-[4.2cqw]">
        <div className="rounded-[3.8cqw] bg-[#0B1220] p-[3.2cqw] text-white">
          <div className="flex items-center justify-between">
            <span className="text-[2.8cqw] text-white/75">Prix fixe garanti</span>
            <span className="flex items-center gap-[1cqw] text-[2.8cqw] font-bold text-emerald-400">
              <ShieldCheck className="h-[3cqw] w-[3cqw]" />
              Photo + PIN
            </span>
          </div>
          <p className="mt-[0.6cqw] font-mono text-[6cqw] font-extrabold leading-tight">
            {formatFcfa(totalFcfa)}
          </p>
          <div className="mt-[2cqw] rounded-[2.6cqw] bg-[#F05A28] py-[2.1cqw] text-center text-[3.3cqw] font-bold text-white">
            Commander maintenant
          </div>
        </div>
        <div className="mx-auto mt-[2.2cqw] h-[1.1cqw] w-[32cqw] rounded-full bg-[#0F172A]/20" />
      </div>
    </div>
  );
}

function DriverScreen({
  scenario,
  driverNetFcfa,
  kmLabel,
}: {
  scenario: PhoneScenario;
  driverNetFcfa: number;
  kmLabel: string;
}) {
  return (
    <div className="flex h-full flex-col justify-between bg-white text-[#0F172A]">
      <div>
        <PhoneStatusBar />
        <div className="space-y-[2.6cqw] px-[5cqw] pt-[1.5cqw]">
          <div className="flex items-center justify-between">
            <span className="rounded-full bg-[#F05A28] px-[2.8cqw] py-[0.8cqw] text-[2.9cqw] font-bold uppercase tracking-wider text-white">
              App Livreur
            </span>
            <span className="inline-flex items-center gap-[1.1cqw] text-[2.9cqw] font-bold text-emerald-600">
              <span className="h-[1.9cqw] w-[1.9cqw] rounded-full bg-emerald-500" />
              En ligne
            </span>
          </div>

          <LiveAbidjanMiniMap variant="driver" />

          <div className="rounded-[3.8cqw] border border-[#F05A28]/25 bg-[#FFF4EE] p-[3.2cqw]">
            <div className="flex items-center justify-between">
              <p className="text-[2.8cqw] font-bold uppercase text-[#9A3412]">Votre gain net</p>
              <span className="rounded-full bg-white px-[2.2cqw] py-[0.5cqw] font-mono text-[2.6cqw] font-bold text-[#EA580C]">
                {scenario.pickupDistanceLabel}
              </span>
            </div>
            <p className="mt-[0.6cqw] font-mono text-[6.4cqw] font-extrabold leading-none text-[#EA580C]">
              {formatFcfa(driverNetFcfa)}
            </p>
            <p className="mt-[1.2cqw] text-[2.9cqw] font-semibold text-[#64748B]">
              {kmLabel} · {VEHICLE_META[scenario.vehicle].label}
            </p>
          </div>

          <div className="space-y-[1.8cqw] rounded-[3.6cqw] border border-[#E2E8F0] bg-[#F8FAFC] p-[3cqw]">
            <div className="flex items-center gap-[1.8cqw] text-[3.2cqw] font-bold text-[#0F172A]">
              <Navigation className="h-[3.1cqw] w-[3.1cqw] shrink-0 text-[#F05A28]" />
              <span className="truncate">{scenario.pickup}</span>
            </div>
            <p className="truncate pl-[4.9cqw] text-[2.9cqw] font-medium text-[#64748B]">
              → {scenario.dropoff}
            </p>
          </div>

          <div className="flex items-center gap-[1.6cqw] text-[2.9cqw] font-semibold text-[#475569]">
            <CheckCircle2 className="h-[3.3cqw] w-[3.3cqw] shrink-0 text-emerald-500" />
            <span className="truncate">{scenario.driverName}</span>
          </div>
        </div>
      </div>

      <div className="px-[5cqw] pb-[4.2cqw]">
        <div className="rounded-[3cqw] bg-[#F05A28] py-[2.8cqw] text-center text-[3.5cqw] font-extrabold text-white">
          Accepter la course
        </div>
        <div className="mx-auto mt-[2.2cqw] h-[1.1cqw] w-[32cqw] rounded-full bg-[#0F172A]/20" />
      </div>
    </div>
  );
}

export interface PhoneDuoProps {
  paused?: boolean;
}

/**
 * Duo de deux smartphones 2D réalistes côte à côte (zéro 3D, zéro ombre grise au milieu) :
 * - Mouvement vertical 2D doux et indépendant (aucune bascule au survol de la souris)
 * - Mini-carte d'Abidjan animée en direct dans les deux écrans + glissement fluide toutes les 6 s
 * - Pastilles cliquables pour changer de trajet d'Abidjan.
 */
export function PhoneDuo({ paused = false }: PhoneDuoProps) {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const [index, setIndex] = useState(0);
  const [prevIndex, setPrevIndex] = useState<number | null>(null);
  const [inView, setInView] = useState(true);

  useEffect(() => {
    const el = wrapperRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const obs = new IntersectionObserver(
      (entries) => setInView(Boolean(entries[0]?.isIntersecting)),
      { threshold: 0.05 },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  useEffect(() => {
    if (paused || !inView) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;

    const timer = window.setInterval(() => {
      if (document.hidden) return;
      setIndex((curr) => {
        setPrevIndex(curr);
        return (curr + 1) % SCENARIOS.length;
      });
    }, 6000);
    return () => window.clearInterval(timer);
  }, [paused, inView]);

  const quotes = useMemo(
    () =>
      SCENARIOS.map((s) => {
        const q = computeQuote(s.vehicle, s.distanceMeters, {}, REFERENCE_DATE);
        return {
          totalFcfa: q.totalFcfa,
          driverNetFcfa: q.driverEarningFcfa,
          kmLabel: `${q.billedKm.toLocaleString('fr-FR')} km`,
        };
      }),
    [],
  );

  const currentScenario = SCENARIOS[index]!;
  const currentQuote = quotes[index]!;
  const previousScenario = prevIndex !== null ? SCENARIOS[prevIndex]! : null;
  const previousQuote = prevIndex !== null ? quotes[prevIndex]! : null;

  return (
    <div ref={wrapperRef} className="relative mx-auto w-full max-w-[540px] py-2">
      {/* Deux vrais smartphones 2D côte à côte (sans chevauchement, sans ombre grise au milieu) */}
      <div className="relative flex items-start justify-center gap-3.5 sm:gap-5">
        {/* Smartphone gauche — App Client (flottement 2D doux) */}
        <div
          className={`w-[50%] sm:w-[49%] ${paused || !inView ? 'is-paused-anim' : ''} phone-float-a`}
        >
          <RealisticPhoneFrame>
            {previousScenario && previousQuote && (
              <div className="absolute inset-0">
                <SenderScreen
                  scenario={previousScenario}
                  totalFcfa={previousQuote.totalFcfa}
                  kmLabel={previousQuote.kmLabel}
                />
              </div>
            )}
            <div
              key={currentScenario.id}
              className={`absolute inset-0 ${prevIndex !== null ? 'phone-slide-in' : ''}`}
            >
              <SenderScreen
                scenario={currentScenario}
                totalFcfa={currentQuote.totalFcfa}
                kmLabel={currentQuote.kmLabel}
              />
            </div>
          </RealisticPhoneFrame>
        </div>

        {/* Smartphone droit — App Livreur (décalé vers le bas, flottement 2D opposé) */}
        <div
          className={`mt-7 w-[47%] sm:mt-9 sm:w-[46%] ${paused || !inView ? 'is-paused-anim' : ''} phone-float-b`}
        >
          <RealisticPhoneFrame>
            {previousScenario && previousQuote && (
              <div className="absolute inset-0">
                <DriverScreen
                  scenario={previousScenario}
                  driverNetFcfa={previousQuote.driverNetFcfa}
                  kmLabel={previousQuote.kmLabel}
                />
              </div>
            )}
            <div
              key={currentScenario.id}
              className={`absolute inset-0 ${prevIndex !== null ? 'phone-slide-in' : ''}`}
            >
              <DriverScreen
                scenario={currentScenario}
                driverNetFcfa={currentQuote.driverNetFcfa}
                kmLabel={currentQuote.kmLabel}
              />
            </div>
          </RealisticPhoneFrame>
        </div>
      </div>

      {/* Légende + pastilles de sélection de trajet */}
      <div className="relative z-20 mt-4 flex flex-wrap items-center justify-center gap-2 text-center">
        <span
          className="rounded-full border px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider"
          style={{
            borderColor: 'var(--border-strong, rgba(15, 23, 42, 0.16))',
            backgroundColor: 'var(--surface, #ffffff)',
            color: 'var(--text-secondary, #475569)',
          }}
        >
          Exemple
        </span>
        <p className="text-xs font-semibold" style={{ color: 'var(--text-secondary, #475569)' }}>
          {currentScenario.pickup.split(' · ')[0]} → {currentScenario.dropoff.split(' · ')[0]} ·{' '}
          {VEHICLE_META[currentScenario.vehicle].label}
        </p>
        <div className="flex items-center gap-1.5 pl-1">
          {SCENARIOS.map((s, idx) => (
            <button
              key={s.id}
              type="button"
              aria-label={`Afficher l'exemple ${s.pickup}`}
              onClick={() => {
                setPrevIndex(index);
                setIndex(idx);
              }}
              className="h-2 rounded-full transition-all"
              style={{
                width: idx === index ? '18px' : '6px',
                backgroundColor:
                  idx === index ? '#F05A28' : 'var(--border-strong, rgba(15,23,42,0.22))',
              }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
