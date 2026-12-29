'use client';

import { computeQuote, formatFcfa, VEHICLE_META, type VehicleType } from '@boro/core';
import {
  CheckCircle2,
  Clock,
  MapPin,
  Navigation,
  Package,
  ShieldCheck,
  Signal,
  Wallet,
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
  paymentLabel: string;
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
    paymentLabel: 'Wave · Payé',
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
    paymentLabel: 'Orange Money',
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
    paymentLabel: 'Espèces',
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
    paymentLabel: 'MTN MoMo',
  },
];

const REFERENCE_DATE = new Date('2026-12-26T14:00:00Z');

export interface RealisticPhoneFrameProps {
  children: ReactNode;
  className?: string;
}

/**
 * Coque smartphone moderne réaliste (bord titane fin 6 px, angles arrondis 34 px, zéro ovale, zéro ombre grise) :
 * - `.phone-host` porte `container-type: inline-size` pour que tous les `cqw` se calent sur la largeur du téléphone.
 * - Vrais boutons physiques latéraux collés au rail métallique.
 */
export function RealisticPhoneFrame({ children, className = '' }: RealisticPhoneFrameProps) {
  return (
    <div className={`phone-host select-none ${className}`}>
      {/* Boutons latéraux gauche (silence + volume haut/bas) */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -left-[2.5px] top-[15%] h-[4.5%] w-[2.5px] rounded-l-sm bg-[#475569]"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -left-[2.5px] top-[22%] h-[8%] w-[2.5px] rounded-l-sm bg-[#475569]"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -left-[2.5px] top-[32%] h-[8%] w-[2.5px] rounded-l-sm bg-[#475569]"
      />
      {/* Bouton latéral droit (alimentation) */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -right-[2.5px] top-[25%] h-[10.5%] w-[2.5px] rounded-r-sm bg-[#475569]"
      />

      {/* Coque métallique fine (aucun ovale, aucune ombre grise) */}
      <div className="phone-frame">
        <div className="phone-screen">{children}</div>
      </div>
    </div>
  );
}

function PhoneStatusBar() {
  return (
    <div className="flex items-center justify-between px-[5.5cqw] pt-[3cqw] pb-[1.5cqw] text-[3.3cqw] font-bold text-[#0F172A]">
      <span>9:41</span>
      {/* Dynamic Island réaliste avec lentille frontale */}
      <div className="flex h-[4.6cqw] w-[27cqw] items-center justify-end rounded-full bg-[#090D16] px-[2.2cqw]">
        <span className="h-[2.1cqw] w-[2.1cqw] rounded-full bg-[#1E3A5F] ring-[0.6cqw] ring-[#1E293B]" />
      </div>
      <div className="flex items-center gap-[1.3cqw]">
        <Signal className="h-[3.2cqw] w-[3.2cqw]" />
        <Wifi className="h-[3.2cqw] w-[3.2cqw]" />
        <span className="inline-flex h-[2.8cqw] w-[5.4cqw] items-center rounded-[0.9cqw] border border-[#0F172A] p-[0.4cqw]">
          <span className="block h-full w-[84%] rounded-[0.4cqw] bg-[#0F172A]" />
        </span>
      </div>
    </div>
  );
}

/**
 * Mini-carte vectorielle réaliste d'Abidjan avec itinéraire animé et point livreur en mouvement.
 */
function LiveAbidjanMiniMap({ variant }: { variant: 'client' | 'driver' }) {
  return (
    <div className="relative h-[40cqw] w-full overflow-hidden rounded-[4.5cqw] border border-[#DCE5F0] bg-[#EEF4FB]">
      <svg
        viewBox="0 0 220 130"
        className="h-full w-full"
        aria-hidden="true"
        preserveAspectRatio="xMidYMid slice"
      >
        {/* Lagune Ébrié */}
        <path
          d="M-10 86 Q 55 72, 115 88 T 230 80 L 230 116 Q 165 124, 108 110 T -10 118 Z"
          fill="#CBE2FA"
        />
        {/* Parcs / zones Cocody & Banco */}
        <rect x="12" y="10" width="46" height="28" rx="8" fill="#DCFCE7" opacity="0.88" />
        <rect x="148" y="14" width="54" height="26" rx="8" fill="#DCFCE7" opacity="0.72" />
        {/* Réseau routier principal */}
        <g stroke="#FFFFFF" strokeWidth="3.6" fill="none" strokeLinecap="round">
          <path d="M0 36 L220 30" />
          <path d="M0 64 L220 58" />
          <path d="M58 0 L52 130" />
          <path d="M126 0 L132 130" />
          <path d="M180 0 L174 130" />
        </g>
        <g stroke="#CBD5E1" strokeWidth="1" fill="none">
          <path d="M0 36 L220 30" />
          <path d="M0 64 L220 58" />
          <path d="M58 0 L52 130" />
          <path d="M126 0 L132 130" />
        </g>

        {/* Itinéraire tracé en temps réel */}
        <path
          d={
            variant === 'client'
              ? 'M 36 32 C 74 32, 92 56, 128 60 C 154 63, 166 86, 184 96'
              : 'M 42 96 C 74 86, 100 62, 130 56 C 154 50, 170 36, 186 32'
          }
          fill="none"
          stroke={variant === 'client' ? '#1D4ED8' : '#F05A28'}
          strokeWidth="3.6"
          strokeLinecap="round"
          strokeDasharray="6 5"
          className="phone-route-dash"
        />

        {/* Point de départ */}
        <circle
          cx={variant === 'client' ? 36 : 42}
          cy={variant === 'client' ? 32 : 96}
          r="6"
          fill="#FFFFFF"
          stroke="#1D4ED8"
          strokeWidth="3"
        />

        {/* Point d'arrivée */}
        <circle
          cx={variant === 'client' ? 184 : 186}
          cy={variant === 'client' ? 96 : 32}
          r="6.5"
          fill="#F05A28"
          stroke="#FFFFFF"
          strokeWidth="2.4"
        />

        {/* Livreur en mouvement sur la carte */}
        <g className="phone-map-courier">
          <circle cx="112" cy="58" r="11" fill="#F05A28" opacity="0.22" />
          <circle cx="112" cy="58" r="5.5" fill="#F05A28" stroke="#FFFFFF" strokeWidth="2.2" />
        </g>
      </svg>

      {/* Pastille statut carte */}
      <div className="absolute left-[2.8cqw] top-[2.8cqw] inline-flex items-center gap-[1.5cqw] rounded-full bg-white/95 px-[2.8cqw] py-[1cqw] text-[3cqw] font-bold text-[#0F172A]">
        <span className="h-[2cqw] w-[2cqw] rounded-full bg-emerald-500" />
        <span>{variant === 'client' ? 'GPS en direct' : 'Trajet optimal'}</span>
      </div>
    </div>
  );
}

function PhoneBrandLogo() {
  return (
    <span className="inline-flex items-center gap-[1.5cqw]">
      <svg
        viewBox="0 0 64 64"
        fill="none"
        aria-hidden="true"
        className="h-[5.4cqw] w-[5.4cqw] shrink-0"
      >
        <rect x="4" y="21" width="10" height="4" rx="2" fill="#F05A28" />
        <rect x="7" y="29" width="7" height="4" rx="2" fill="#F05A28" opacity="0.82" />
        <polygon points="36,10 56,21 36,32 16,21" fill="#FF7A45" />
        <polygon points="16,21 36,32 36,54 16,43" fill="#F05A28" />
        <polygon points="36,32 56,21 56,43 36,54" fill="#0F172A" />
        <polygon points="29,14 43,22 39,24.4 25,16.4" fill="#0D7D7C" />
        <polygon points="39,24.4 43,22 43,35 39,37.2" fill="#0D7D7C" />
      </svg>
      <span className="text-[4.2cqw] font-extrabold tracking-tight text-[#0F172A]">
        Fast<span className="text-[#F05A28]">Livrô</span>
      </span>
    </span>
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
        <div className="space-y-[3cqw] px-[5cqw] pt-[1.8cqw]">
          <div className="flex items-center justify-between">
            <PhoneBrandLogo />
            <span className="font-mono text-[3.1cqw] font-bold text-[#475569]">
              {kmLabel} · ~{scenario.etaMin} min
            </span>
          </div>

          <LiveAbidjanMiniMap variant="client" />

          {/* Trajet */}
          <div className="space-y-[2.4cqw] rounded-[4cqw] border border-[#E2E8F0] bg-[#F8FAFC] p-[3.2cqw]">
            <div className="flex items-start gap-[2.2cqw]">
              <span className="mt-[1.2cqw] h-[2.4cqw] w-[2.4cqw] shrink-0 rounded-full bg-[#1D4ED8]" />
              <div className="min-w-0">
                <p className="text-[2.7cqw] font-bold uppercase text-[#64748B]">Ramassage</p>
                <p className="truncate text-[3.6cqw] font-bold text-[#0F172A]">{scenario.pickup}</p>
              </div>
            </div>
            <div className="flex items-start gap-[2.2cqw]">
              <MapPin className="mt-[0.5cqw] h-[3.2cqw] w-[3.2cqw] shrink-0 text-[#F05A28]" />
              <div className="min-w-0">
                <p className="text-[2.7cqw] font-bold uppercase text-[#64748B]">Livraison</p>
                <p className="truncate text-[3.6cqw] font-bold text-[#0F172A]">{scenario.dropoff}</p>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between rounded-[3.6cqw] bg-[#EFF6FF] px-[3.2cqw] py-[2.4cqw]">
            <span className="flex min-w-0 items-center gap-[1.8cqw] truncate text-[3.2cqw] font-semibold text-[#0F172A]">
              <Package className="h-[3.6cqw] w-[3.6cqw] shrink-0 text-[#1D4ED8]" />
              <span className="truncate">
                {VEHICLE_META[scenario.vehicle].label} · {scenario.parcelLabel}
              </span>
            </span>
            <span className="ml-1 shrink-0 font-mono text-[3.1cqw] font-extrabold text-[#1D4ED8]">
              PIN {scenario.pinCode}
            </span>
          </div>

          {/* Info livreur & paiement */}
          <div className="flex items-center justify-between px-[1cqw] text-[3.1cqw] font-semibold text-[#475569]">
            <span className="inline-flex items-center gap-[1.4cqw] truncate">
              <CheckCircle2 className="h-[3.4cqw] w-[3.4cqw] shrink-0 text-emerald-500" />
              <span className="truncate">{scenario.driverName}</span>
            </span>
            <span className="shrink-0 rounded-full bg-[#F1F5F9] px-[2.4cqw] py-[0.7cqw] text-[2.8cqw] font-bold text-[#0F172A]">
              {scenario.paymentLabel}
            </span>
          </div>
        </div>
      </div>

      {/* Pied d'écran client */}
      <div className="px-[5cqw] pb-[3.6cqw]">
        <div className="rounded-[4cqw] bg-[#0B1220] p-[3.4cqw] text-white">
          <div className="flex items-center justify-between">
            <span className="text-[3cqw] text-white/75">Prix fixe garanti</span>
            <span className="flex items-center gap-[1cqw] text-[3cqw] font-bold text-emerald-400">
              <ShieldCheck className="h-[3.2cqw] w-[3.2cqw]" />
              Photo + PIN
            </span>
          </div>
          <p className="mt-[0.8cqw] font-mono text-[6.4cqw] font-extrabold leading-tight">
            {formatFcfa(totalFcfa)}
          </p>
          <div className="mt-[2.2cqw] rounded-[2.8cqw] bg-[#F05A28] py-[2.4cqw] text-center text-[3.6cqw] font-bold text-white">
            Commander maintenant
          </div>
        </div>
        <div className="mx-auto mt-[2.2cqw] h-[1.2cqw] w-[34cqw] rounded-full bg-[#0F172A]/20" />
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
        <div className="space-y-[3cqw] px-[5cqw] pt-[1.8cqw]">
          <div className="flex items-center justify-between">
            <PhoneBrandLogo />
            <span className="inline-flex items-center gap-[1.2cqw] text-[3.1cqw] font-bold text-emerald-600">
              <span className="h-[2cqw] w-[2cqw] rounded-full bg-emerald-500" />
              En ligne
            </span>
          </div>

          <LiveAbidjanMiniMap variant="driver" />

          <div className="rounded-[4cqw] border border-[#F05A28]/25 bg-[#FFF4EE] p-[3.4cqw]">
            <div className="flex items-center justify-between">
              <p className="text-[3cqw] font-bold uppercase text-[#9A3412]">Votre gain net</p>
              <span className="rounded-full bg-white px-[2.4cqw] py-[0.6cqw] font-mono text-[2.8cqw] font-bold text-[#EA580C]">
                {scenario.pickupDistanceLabel}
              </span>
            </div>
            <p className="mt-[0.8cqw] font-mono text-[6.8cqw] font-extrabold leading-none text-[#EA580C]">
              {formatFcfa(driverNetFcfa)}
            </p>
            <p className="mt-[1.4cqw] text-[3.1cqw] font-semibold text-[#64748B]">
              {kmLabel} · {VEHICLE_META[scenario.vehicle].label}
            </p>
          </div>

          <div className="space-y-[2cqw] rounded-[4cqw] border border-[#E2E8F0] bg-[#F8FAFC] p-[3.2cqw]">
            <div className="flex items-center gap-[2cqw] text-[3.5cqw] font-bold text-[#0F172A]">
              <Navigation className="h-[3.3cqw] w-[3.3cqw] shrink-0 text-[#F05A28]" />
              <span className="truncate">{scenario.pickup}</span>
            </div>
            <p className="truncate pl-[5.3cqw] text-[3.1cqw] font-medium text-[#64748B]">
              → {scenario.dropoff}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-[2cqw]">
            <div className="flex items-center gap-[1.5cqw] rounded-[3cqw] bg-[#F8FAFC] px-[2.6cqw] py-[2cqw] text-[2.9cqw] font-bold text-[#0F172A]">
              <Clock className="h-[3.2cqw] w-[3.2cqw] shrink-0 text-[#1D4ED8]" />
              <span>~{scenario.etaMin} min</span>
            </div>
            <div className="flex items-center gap-[1.5cqw] rounded-[3cqw] bg-[#F8FAFC] px-[2.6cqw] py-[2cqw] text-[2.9cqw] font-bold text-[#0F172A]">
              <Wallet className="h-[3.2cqw] w-[3.2cqw] shrink-0 text-emerald-600" />
              <span className="truncate">{scenario.paymentLabel}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="px-[5cqw] pb-[3.6cqw]">
        <div className="rounded-[3.2cqw] bg-[#F05A28] py-[3cqw] text-center text-[3.8cqw] font-extrabold text-white">
          Accepter la course
        </div>
        <div className="mx-auto mt-[2.2cqw] h-[1.2cqw] w-[34cqw] rounded-full bg-[#0F172A]/20" />
      </div>
    </div>
  );
}

export interface PhoneDuoProps {
  paused?: boolean;
}

/**
 * Duo de deux smartphones réalistes côte à côte (coque droite fine 6 px, zéro ovale, zéro ombre grise) :
 * - Mouvement vertical doux et continu + mini-carte d'Abidjan animée en direct dans les deux écrans
 * - Synchronisation automatique toutes les 6 s sur 4 trajets réels d'Abidjan.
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
      {/* Deux smartphones réalistes côte à côte (coque fine, zéro ovale, zéro ombre au milieu) */}
      <div className="relative flex items-start justify-center gap-3.5 sm:gap-5">
        {/* Smartphone gauche — App Client */}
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

        {/* Smartphone droit — App Livreur */}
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
