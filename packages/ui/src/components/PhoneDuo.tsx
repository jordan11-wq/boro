'use client';

import { computeQuote, formatFcfa, VEHICLE_META, type VehicleType } from '@boro/core';
import { CheckCircle2, MapPin, Navigation, Package, ShieldCheck, Wifi } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';

import { ParcelCube3D } from './ParcelCube3D';
import { VehicleIllustration } from './VehicleIllustration';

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
}

const SCENARIOS: readonly PhoneScenario[] = [
  {
    id: 'cocody-plateau',
    pickup: 'Cocody · Angré 8e Tranche',
    dropoff: 'Plateau · Avenue Franchet d’Esperey',
    distanceMeters: 6200,
    etaMin: 18,
    vehicle: 'moto',
    parcelLabel: 'Dossier urgent & clés',
    pinCode: '4829',
    driverName: 'Kouadio B. · Moto',
  },
  {
    id: 'yopougon-marcory',
    pickup: 'Yopougon · Carrefour Siporex',
    dropoff: 'Marcory · Zone 4C',
    distanceMeters: 14200,
    etaMin: 34,
    vehicle: 'tricycle',
    parcelLabel: '4 cartons vêtements boutique',
    pinCode: '7193',
    driverName: 'Koné I. · Tricycle',
  },
  {
    id: 'abobo-bingerville',
    pickup: 'Abobo · Gare Samaké',
    dropoff: 'Bingerville · Cité Feh Kessé',
    distanceMeters: 18600,
    etaMin: 42,
    vehicle: 'bachee',
    parcelLabel: 'Réfrigérateur + micro-ondes',
    pinCode: '3054',
    driverName: 'Traoré M. · Bâchée',
  },
  {
    id: 'treichville-bassam',
    pickup: 'Treichville · Avenue 12',
    dropoff: 'Grand-Bassam · Quartier France',
    distanceMeters: 28000,
    etaMin: 48,
    vehicle: 'fourgonnette',
    parcelLabel: 'Stock colis e-commerce',
    pinCode: '9416',
    driverName: 'Diallo A. · Fourgonnette',
  },
];

const REFERENCE_DATE = new Date('2026-12-26T14:00:00Z');

function PhoneStatusBar() {
  return (
    <div className="flex items-center justify-between px-[6cqw] pt-[3.4cqw] pb-[1.5cqw] text-[3.1cqw] font-bold text-[#18181B]">
      <span>9:41</span>
      <div className="h-[4cqw] w-[24cqw] rounded-full bg-[#111114]" />
      <div className="flex items-center gap-[1.5cqw]">
        <Wifi className="h-[3.2cqw] w-[3.2cqw]" />
        <span className="inline-block h-[2.8cqw] w-[5.2cqw] rounded-[0.8cqw] border border-[#18181B] p-[0.4cqw]">
          <span className="block h-full w-[78%] rounded-[0.4cqw] bg-[#18181B]" />
        </span>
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
    <div className="flex h-full flex-col justify-between bg-white text-[#18181B]">
      <div>
        <PhoneStatusBar />
        <div className="space-y-[3.2cqw] px-[5.8cqw] pt-[2cqw]">
          <div className="flex items-center justify-between">
            <span className="rounded-full bg-[#0D7D7C] px-[3cqw] py-[1cqw] text-[3.1cqw] font-bold uppercase tracking-wider text-white">
              App Client
            </span>
            <span className="font-mono text-[3.2cqw] font-bold text-[#64748B]">
              {kmLabel} · ~{scenario.etaMin} min
            </span>
          </div>

          <div className="flex items-center gap-[2.8cqw] rounded-[4cqw] border border-[#E2E8F0] bg-[#F8FAFC] p-[2.8cqw]">
            <VehicleIllustration type={scenario.vehicle} className="h-[11cqw] w-[15cqw] shrink-0" />
            <div className="min-w-0">
              <p className="truncate text-[4cqw] font-extrabold leading-tight text-[#0F172A]">
                {VEHICLE_META[scenario.vehicle].label}
              </p>
              <p className="truncate text-[3.1cqw] font-medium text-[#64748B]">
                Max {VEHICLE_META[scenario.vehicle].maxWeightKg} kg · Prix fixe
              </p>
            </div>
          </div>

          {/* Trajet */}
          <div className="space-y-[2.4cqw] rounded-[4cqw] border border-[#E2E8F0] bg-white p-[3.4cqw]">
            <div className="flex items-start gap-[2.2cqw]">
              <span className="mt-[1.2cqw] h-[2.4cqw] w-[2.4cqw] shrink-0 rounded-full bg-[#0D7D7C]" />
              <div className="min-w-0">
                <p className="text-[2.7cqw] font-bold uppercase text-[#64748B]">Ramassage</p>
                <p className="truncate text-[3.4cqw] font-bold text-[#0F172A]">{scenario.pickup}</p>
              </div>
            </div>
            <div className="flex items-start gap-[2.2cqw]">
              <MapPin className="mt-[0.6cqw] h-[3.1cqw] w-[3.1cqw] shrink-0 text-[#F05A28]" />
              <div className="min-w-0">
                <p className="text-[2.7cqw] font-bold uppercase text-[#64748B]">Livraison</p>
                <p className="truncate text-[3.4cqw] font-bold text-[#0F172A]">{scenario.dropoff}</p>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between rounded-[3.4cqw] bg-[#EBF7F6] px-[3.2cqw] py-[2.2cqw]">
            <span className="flex min-w-0 items-center gap-[1.8cqw] truncate text-[3.1cqw] font-semibold text-[#0F172A]">
              <Package className="h-[3.5cqw] w-[3.5cqw] shrink-0 text-[#0D7D7C]" />
              <span className="truncate">{scenario.parcelLabel}</span>
            </span>
            <span className="ml-1 shrink-0 font-mono text-[3.1cqw] font-extrabold text-[#0D7D7C]">
              PIN {scenario.pinCode}
            </span>
          </div>
        </div>
      </div>

      {/* Pied d'écran client */}
      <div className="px-[5.8cqw] pb-[5.2cqw]">
        <div className="rounded-[4.2cqw] bg-[#0F172A] p-[3.6cqw] text-white">
          <div className="flex items-center justify-between">
            <span className="text-[3cqw] text-white/70">Total affiché</span>
            <span className="flex items-center gap-[1cqw] text-[2.9cqw] font-bold text-emerald-400">
              <ShieldCheck className="h-[3.2cqw] w-[3.2cqw]" />
              Garanti
            </span>
          </div>
          <p className="mt-[0.8cqw] font-mono text-[6.2cqw] font-extrabold">
            {formatFcfa(totalFcfa)}
          </p>
          <div className="mt-[2.4cqw] rounded-[2.8cqw] bg-[#F05A28] py-[2.3cqw] text-center text-[3.4cqw] font-bold text-white">
            Commander
          </div>
        </div>
        <div className="mx-auto mt-[2.6cqw] h-[1.2cqw] w-[32cqw] rounded-full bg-[#18181B]/20" />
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
    <div className="flex h-full flex-col justify-between bg-white text-[#18181B]">
      <div>
        <PhoneStatusBar />
        <div className="space-y-[3.2cqw] px-[5.8cqw] pt-[2cqw]">
          <div className="flex items-center justify-between">
            <span className="rounded-full bg-[#F05A28] px-[3cqw] py-[1cqw] text-[3.1cqw] font-bold uppercase tracking-wider text-white">
              App Livreur
            </span>
            <span className="inline-flex items-center gap-[1.2cqw] text-[3.1cqw] font-bold text-emerald-600">
              <span className="h-[2cqw] w-[2cqw] rounded-full bg-emerald-500" />
              En ligne
            </span>
          </div>

          <div className="rounded-[4.2cqw] border border-[#F05A28]/25 bg-[#FFF4EE] p-[3.8cqw]">
            <p className="text-[3cqw] font-bold uppercase text-[#9A3412]">Votre gain net</p>
            <p className="mt-[0.8cqw] font-mono text-[6.8cqw] font-extrabold leading-none text-[#EA580C]">
              {formatFcfa(driverNetFcfa)}
            </p>
            <p className="mt-[1.4cqw] text-[3.1cqw] font-semibold text-[#64748B]">
              {kmLabel} · {VEHICLE_META[scenario.vehicle].label}
            </p>
          </div>

          <div className="space-y-[2cqw] rounded-[4cqw] border border-[#E2E8F0] bg-[#F8FAFC] p-[3.4cqw]">
            <div className="flex items-center gap-[2cqw] text-[3.3cqw] font-bold text-[#0F172A]">
              <Navigation className="h-[3.3cqw] w-[3.3cqw] shrink-0 text-[#F05A28]" />
              <span className="truncate">{scenario.pickup}</span>
            </div>
            <p className="truncate pl-[5.3cqw] text-[3.1cqw] font-medium text-[#64748B]">
              → {scenario.dropoff}
            </p>
          </div>

          <div className="flex items-center gap-[1.8cqw] text-[3.1cqw] font-semibold text-[#475569]">
            <CheckCircle2 className="h-[3.5cqw] w-[3.5cqw] shrink-0 text-emerald-500" />
            <span className="truncate">{scenario.driverName}</span>
          </div>
        </div>
      </div>

      <div className="px-[5.8cqw] pb-[5.2cqw]">
        <div className="rounded-[3.2cqw] bg-[#F05A28] py-[3cqw] text-center text-[3.6cqw] font-extrabold text-white shadow-sm">
          Accepter la course
        </div>
        <div className="mx-auto mt-[2.6cqw] h-[1.2cqw] w-[32cqw] rounded-full bg-[#18181B]/20" />
      </div>
    </div>
  );
}

export interface PhoneDuoProps {
  paused?: boolean;
  showParcels?: boolean;
}

/**
 * Duo de deux vrais smartphones modernes qui se chevauchent et bougent doucement :
 * - Téléphone gauche 50 % (App Client), Téléphone droit 43 % décalé de 13 % vers le bas (App Livreur)
 * - Coque titane argentée réaliste, barre d'état 9:41, écran blanc lisible, reflet diagonal
 * - Perspective 1500 px, suit la souris (-11° ± 9° Y, 4° ± 6° X) ou balancement doux 9 s
 * - Toutes les 6 s : les deux écrans glissent ensemble vers un autre trajet réel d'Abidjan
 * - 2 colis FastLivrô 3D CSS (devant en bas à gauche, derrière en haut à droite).
 */
export function PhoneDuo({ paused = false, showParcels = true }: PhoneDuoProps) {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const [index, setIndex] = useState(0);
  const [prevIndex, setPrevIndex] = useState<number | null>(null);
  const [tilt, setTilt] = useState<{ rx: number; ry: number } | null>(null);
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

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse') return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    setTilt({
      ry: -11 + nx * 9,
      rx: 4 - ny * 6,
    });
  };

  const handlePointerLeave = () => setTilt(null);

  const animPaused = paused || !inView;

  return (
    <div
      ref={wrapperRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className={`phone-duo-scene relative mx-auto w-full max-w-[540px] py-4 ${animPaused ? 'is-paused-anim' : ''}`}
    >
      {/* Colis 3D #2 derrière en haut à droite */}
      {showParcels && (
        <div className="absolute -right-1 top-0 z-0 sm:right-2">
          <ParcelCube3D size={54} floatDelaySec={-4.6} spinDelaySec={-11.3} paused={animPaused} />
        </div>
      )}

      {/* Duo de téléphones normaux inclinés et animés */}
      <div
        className={`phone-duo-rig relative z-10 flex items-start justify-center ${tilt === null ? 'is-idle' : ''}`}
        style={
          tilt !== null
            ? { transform: `rotateY(${tilt.ry.toFixed(2)}deg) rotateX(${tilt.rx.toFixed(2)}deg)` }
            : undefined
        }
      >
        {/* Smartphone gauche (50 %) — App Client */}
        <div className="phone-frame relative z-20 w-[52%] sm:w-[50%]">
          <div className="phone-bezel">
            <div className="phone-screen">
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
            </div>
          </div>
        </div>

        {/* Smartphone droit (43 %, décalé de 13 % vers le bas) — App Livreur */}
        <div
          className="phone-frame relative z-10 -ml-[8%] w-[45%] sm:w-[43%]"
          style={{ marginTop: '13%' }}
        >
          <div className="phone-bezel">
            <div className="phone-screen">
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
            </div>
          </div>
        </div>
      </div>

      {/* Colis 3D #1 devant en bas à gauche */}
      {showParcels && (
        <div className="absolute bottom-8 left-0 z-30 sm:left-2">
          <ParcelCube3D size={62} floatDelaySec={-1.4} spinDelaySec={-3.1} paused={animPaused} />
        </div>
      )}

      {/* Légende dynamique */}
      <div className="relative z-20 mt-4 flex items-center justify-center gap-2 text-center">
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
        <p
          className="text-xs font-semibold"
          style={{ color: 'var(--text-secondary, #475569)' }}
        >
          {currentScenario.pickup.split(' · ')[0]} → {currentScenario.dropoff.split(' · ')[0]} ·{' '}
          {VEHICLE_META[currentScenario.vehicle].label}
        </p>
      </div>
    </div>
  );
}
