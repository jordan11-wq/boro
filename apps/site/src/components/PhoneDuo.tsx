'use client';

import { computeQuote, formatFcfa, VEHICLE_META, type VehicleType } from '@boro/core';
import { CheckCircle2, MapPin, Navigation, Package, ShieldCheck } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';

import { ParcelCube3D } from '@/components/ParcelCube3D';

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
    <div className="flex h-full flex-col justify-between p-[6.5cqw] pt-[12cqw]">
      <div className="space-y-[3.8cqw]">
        <div className="flex items-center justify-between">
          <span
            className="rounded-full px-[3.2cqw] py-[1.2cqw] text-[3.5cqw] font-bold uppercase tracking-wider text-white"
            style={{ backgroundColor: 'var(--role-a)' }}
          >
            Expéditeur
          </span>
          <span className="font-mono text-[3.6cqw] font-bold" style={{ color: 'var(--text-secondary)' }}>
            {kmLabel} · ~{scenario.etaMin} min
          </span>
        </div>

        <p className="text-[5.2cqw] font-bold leading-tight" style={{ color: 'var(--text)' }}>
          {VEHICLE_META[scenario.vehicle].label} · Prix fixe
        </p>

        {/* Trajet Abidjan */}
        <div
          className="space-y-[2.8cqw] rounded-[4.5cqw] border p-[4cqw]"
          style={{
            borderColor: 'var(--border)',
            backgroundColor: 'var(--surface-muted)',
          }}
        >
          <div className="flex items-start gap-[2.6cqw]">
            <span
              className="mt-[1cqw] h-[2.6cqw] w-[2.6cqw] shrink-0 rounded-full"
              style={{ backgroundColor: 'var(--role-a)' }}
            />
            <div className="min-w-0">
              <p className="text-[3cqw] font-semibold uppercase" style={{ color: 'var(--text-secondary)' }}>
                Ramassage
              </p>
              <p className="truncate text-[3.8cqw] font-bold" style={{ color: 'var(--text)' }}>
                {scenario.pickup}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-[2.6cqw]">
            <MapPin
              className="mt-[0.5cqw] h-[3.4cqw] w-[3.4cqw] shrink-0"
              style={{ color: 'var(--role-b)' }}
            />
            <div className="min-w-0">
              <p className="text-[3cqw] font-semibold uppercase" style={{ color: 'var(--text-secondary)' }}>
                Livraison
              </p>
              <p className="truncate text-[3.8cqw] font-bold" style={{ color: 'var(--text)' }}>
                {scenario.dropoff}
              </p>
            </div>
          </div>
        </div>

        {/* Colis + sécurité */}
        <div
          className="flex items-center justify-between rounded-[4cqw] border px-[3.8cqw] py-[2.8cqw]"
          style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface-tint-a)' }}
        >
          <span className="flex min-w-0 items-center gap-[2cqw] truncate text-[3.5cqw] font-semibold">
            <Package className="h-[3.8cqw] w-[3.8cqw] shrink-0" style={{ color: 'var(--role-a)' }} />
            <span className="truncate">{scenario.parcelLabel}</span>
          </span>
          <span className="ml-1 shrink-0 font-mono text-[3.4cqw] font-bold" style={{ color: 'var(--role-a)' }}>
            PIN {scenario.pinCode}
          </span>
        </div>
      </div>

      {/* Pied d'écran client */}
      <div
        className="rounded-[4.5cqw] p-[4cqw] text-white"
        style={{ backgroundColor: '#1b1512' }}
      >
        <div className="flex items-center justify-between">
          <span className="text-[3.3cqw] text-white/70">Total affiché</span>
          <span className="flex items-center gap-[1.2cqw] text-[3.2cqw] font-semibold text-emerald-400">
            <ShieldCheck className="h-[3.5cqw] w-[3.5cqw]" />
            Garanti
          </span>
        </div>
        <p className="mt-[1cqw] font-mono text-[6.8cqw] font-extrabold">{formatFcfa(totalFcfa)}</p>
        <div
          className="mt-[2.8cqw] rounded-[3cqw] py-[2.5cqw] text-center text-[3.7cqw] font-bold text-white"
          style={{ backgroundColor: 'var(--brand)' }}
        >
          Confirmer la livraison
        </div>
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
    <div className="flex h-full flex-col justify-between p-[6.5cqw] pt-[12cqw]">
      <div className="space-y-[3.8cqw]">
        <div className="flex items-center justify-between">
          <span
            className="rounded-full px-[3.2cqw] py-[1.2cqw] text-[3.5cqw] font-bold uppercase tracking-wider text-white"
            style={{ backgroundColor: 'var(--role-b)' }}
          >
            Livreur
          </span>
          <span className="inline-flex items-center gap-[1.4cqw] text-[3.4cqw] font-bold text-emerald-500">
            <span className="h-[2.2cqw] w-[2.2cqw] rounded-full bg-emerald-500" />
            En ligne
          </span>
        </div>

        <div
          className="rounded-[4.5cqw] border p-[4.2cqw]"
          style={{
            borderColor: 'var(--border)',
            backgroundColor: 'var(--surface-tint-b)',
          }}
        >
          <p className="text-[3.3cqw] font-semibold uppercase" style={{ color: 'var(--text-secondary)' }}>
            Gain net estimé
          </p>
          <p
            className="mt-[0.8cqw] font-mono text-[7.4cqw] font-extrabold leading-none"
            style={{ color: 'var(--role-b)' }}
          >
            {formatFcfa(driverNetFcfa)}
          </p>
          <p className="mt-[1.6cqw] text-[3.3cqw] font-semibold" style={{ color: 'var(--text-secondary)' }}>
            {kmLabel} · {VEHICLE_META[scenario.vehicle].label}
          </p>
        </div>

        <div
          className="space-y-[2.2cqw] rounded-[4.2cqw] border p-[3.8cqw]"
          style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface-muted)' }}
        >
          <div className="flex items-center gap-[2cqw] text-[3.5cqw] font-bold">
            <Navigation className="h-[3.5cqw] w-[3.5cqw] shrink-0" style={{ color: 'var(--role-b)' }} />
            <span className="truncate">{scenario.pickup}</span>
          </div>
          <p className="truncate pl-[5.5cqw] text-[3.4cqw]" style={{ color: 'var(--text-secondary)' }}>
            → {scenario.dropoff}
          </p>
        </div>

        <div className="flex items-center gap-[2cqw] text-[3.4cqw] font-semibold" style={{ color: 'var(--text-secondary)' }}>
          <CheckCircle2 className="h-[3.8cqw] w-[3.8cqw] shrink-0 text-emerald-500" />
          <span className="truncate">{scenario.driverName}</span>
        </div>
      </div>

      <div
        className="rounded-[3.4cqw] py-[3.2cqw] text-center text-[3.9cqw] font-extrabold text-white"
        style={{ backgroundColor: 'var(--role-b)' }}
      >
        Accepter la course
      </div>
    </div>
  );
}

/**
 * 5. Duo de téléphones qui se chevauchent + 2 colis 3D CSS :
 * - Téléphone gauche 50 % (Expéditeur), Téléphone droit 43 % décalé 13 % bas
 * - Perspective 1500 px, inclinaison -11° ± 9° (Y) / 4° ± 6° (X) selon souris, sinon balancement 9 s
 * - Toutes les 6 s : slide depuis la droite en 0,7 s + légende « Exemple »
 */
export function PhoneDuo({ paused = false }: { paused?: boolean }) {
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
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1; // -1..1
    const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1; // -1..1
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
      {/* Colis 3D #2 derrière en haut à droite (délai négatif décalé) */}
      <div className="absolute -right-2 top-0 z-0 sm:right-2">
        <ParcelCube3D size={56} floatDelaySec={-4.6} spinDelaySec={-11.3} paused={animPaused} />
      </div>

      {/* Duo de téléphones inclinés */}
      <div
        className={`phone-duo-rig relative z-10 flex items-start justify-center ${tilt === null ? 'is-idle' : ''}`}
        style={
          tilt !== null
            ? { transform: `rotateY(${tilt.ry.toFixed(2)}deg) rotateX(${tilt.rx.toFixed(2)}deg)` }
            : undefined
        }
      >
        {/* Téléphone gauche : 50 % largeur — Rôle A Expéditeur */}
        <div className="phone-frame relative z-20 w-[52%] sm:w-[50%]">
          <div className="phone-bezel">
            <div className="pointer-events-none absolute left-1/2 top-[3.4cqw] z-30 h-[4cqw] w-[26cqw] -translate-x-1/2 rounded-full bg-black" />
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
                style={{ backgroundColor: 'var(--surface)' }}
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

        {/* Téléphone droit : 43 % largeur, décalé de 13 % vers le bas et glissé dessous — Rôle B Livreur */}
        <div
          className="phone-frame relative z-10 -ml-[9%] w-[45%] sm:w-[43%]"
          style={{ marginTop: '13%' }}
        >
          <div className="phone-bezel">
            <div className="pointer-events-none absolute left-1/2 top-[3.4cqw] z-30 h-[4cqw] w-[26cqw] -translate-x-1/2 rounded-full bg-black" />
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
                style={{ backgroundColor: 'var(--surface)' }}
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
      <div className="absolute bottom-9 left-0 z-30 sm:left-2">
        <ParcelCube3D size={64} floatDelaySec={-1.4} spinDelaySec={-3.1} paused={animPaused} />
      </div>

      {/* Légende synchronisée */}
      <div className="relative z-20 mt-4 flex items-center justify-center gap-2 text-center">
        <span
          className="rounded-full border px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider"
          style={{
            borderColor: 'var(--border-strong)',
            backgroundColor: 'var(--surface)',
            color: 'var(--text-secondary)',
          }}
        >
          Exemple
        </span>
        <p className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
          {currentScenario.pickup.split(' · ')[0]} → {currentScenario.dropoff.split(' · ')[0]} ·{' '}
          {VEHICLE_META[currentScenario.vehicle].label}
        </p>
      </div>
    </div>
  );
}
