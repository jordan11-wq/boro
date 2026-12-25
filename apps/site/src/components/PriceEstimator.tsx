'use client';

import {
  DRIVER_BOOST_OPTIONS,
  VEHICLE_META,
  computeOrderPrice,
  formatFcfa,
  type FixedPriceVehicleType,
} from '@boro/core';
import { Card, PriceTag, VehicleIllustration } from '@boro/ui';
import { ArrowRight, Calculator, Clock } from 'lucide-react';
import { useState } from 'react';

import { SITE_LINKS } from '@/lib/links';

const SIMULATOR_VEHICLES: FixedPriceVehicleType[] = ['moto', 'tricycle', 'voiture', 'bachee'];

export function PriceEstimator() {
  const [vehicle, setVehicle] = useState<FixedPriceVehicleType>('moto');
  const [distanceKm, setDistanceKm] = useState<number>(8);
  const [nightMode, setNightMode] = useState<boolean>(false);
  const [boostFcfa, setBoostFcfa] = useState<number>(0);

  const breakdown = computeOrderPrice({
    vehicleType: vehicle,
    distanceMeters: distanceKm * 1000,
    options: { driverBoostFcfa: boostFcfa },
    at: new Date(nightMode ? '2026-12-20T22:00:00Z' : '2026-12-20T12:00:00Z'),
  });

  return (
    <Card
      variant="elevated"
      padding="lg"
      className="border-white/15 bg-white text-ink-950 shadow-[0_24px_60px_rgba(0,0,0,0.35)]"
    >
      <div className="mb-5 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
            <Calculator className="h-5 w-5" />
          </span>
          <div>
            <h3 className="text-lg font-extrabold text-ink-950">Estimer le prix en FCFA</h3>
            <p className="text-xs font-medium text-ink-500">
              Prix fixe garanti avant validation, zéro négociation
            </p>
          </div>
        </div>
        <span className="hidden rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700 sm:inline-flex">
          Tarif direct
        </span>
      </div>

      <div className="space-y-4">
        <div>
          <span className="mb-2 block text-xs font-extrabold uppercase tracking-wider text-ink-500">
            1. Choisissez votre véhicule
          </span>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {SIMULATOR_VEHICLES.map((type) => {
              const meta = VEHICLE_META[type];
              const active = vehicle === type;
              return (
                <button
                  key={type}
                  type="button"
                  onClick={() => setVehicle(type)}
                  className={`nomax-card-lift flex flex-col items-center rounded-2xl border p-2.5 text-center transition ${
                    active
                      ? 'border-2 border-brand-500 bg-brand-50/60 text-brand-700 shadow-warm'
                      : 'border-ink-200 bg-white text-ink-800 hover:border-brand-300'
                  }`}
                >
                  <VehicleIllustration type={type} className="h-11 w-16" />
                  <span className="mt-1 text-xs font-extrabold text-ink-950">{meta.label}</span>
                  <span className="text-[10px] font-medium text-ink-500">
                    Max {meta.maxWeightKg} kg
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <div className="mb-2 flex items-center justify-between">
            <label
              htmlFor="distance-range"
              className="text-xs font-extrabold uppercase tracking-wider text-ink-500"
            >
              2. Distance estimée sur Abidjan
            </label>
            <span className="rounded-full bg-[#FAF8F5] px-2.5 py-0.5 font-mono text-sm font-extrabold text-ink-950">
              {distanceKm} km
            </span>
          </div>
          <input
            id="distance-range"
            type="range"
            min={2}
            max={25}
            step={1}
            value={distanceKm}
            onChange={(event) => setDistanceKm(Number(event.target.value))}
            className="h-2.5 w-full cursor-pointer accent-brand-500"
          />
          <div className="mt-1 flex justify-between text-[11px] font-medium text-ink-500">
            <span>2 km (même commune)</span>
            <span>12 km (inter-communes)</span>
            <span>25 km (Grand Abidjan)</span>
          </div>
        </div>

        <div className="grid gap-2.5 sm:grid-cols-2">
          <label className="flex cursor-pointer items-center justify-between rounded-xl border border-ink-200 bg-[#FAF8F5] px-3.5 py-2.5 transition hover:border-brand-300">
            <span className="flex items-center gap-2 text-xs font-bold text-ink-800">
              <Clock className="h-4 w-4 text-brand-600" />
              Tarif de nuit (≥ 21 h)
            </span>
            <input
              type="checkbox"
              checked={nightMode}
              onChange={(event) => setNightMode(event.target.checked)}
              className="h-4 w-4 accent-brand-500"
            />
          </label>

          <div className="flex items-center justify-between gap-1 rounded-xl border border-ink-200 bg-[#FAF8F5] px-2.5 py-1.5">
            {DRIVER_BOOST_OPTIONS.map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => setBoostFcfa(opt)}
                className={`flex-1 rounded-lg py-1 font-mono text-[11px] font-bold transition ${
                  boostFcfa === opt
                    ? 'bg-ink-950 text-white'
                    : 'text-ink-600 hover:bg-white hover:text-ink-950'
                }`}
              >
                {opt === 0 ? 'Base' : `+${opt}`}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col justify-between gap-4 rounded-2xl bg-[#121726] p-5 text-white sm:flex-row sm:items-center">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-white/60">
              Prix estimé ({VEHICLE_META[vehicle].label} · {breakdown.billedKm} km)
            </p>
            <div className="mt-1">
              <PriceTag amountFcfa={breakdown.totalFcfa} size="lg" className="text-white" />
            </div>
            <p className="mt-1 text-xs text-white/70">
              Forfait {formatFcfa(breakdown.baseFcfa)} + distance{' '}
              {formatFcfa(breakdown.distanceFcfa)}
              {breakdown.isNight ? ` + nuit ${formatFcfa(breakdown.nightSurchargeFcfa)}` : ''}
              {breakdown.driverBoostFcfa > 0
                ? ` + bonus ${formatFcfa(breakdown.driverBoostFcfa)}`
                : ''}
            </p>
          </div>
          <a
            href={SITE_LINKS.clientOrderUrl}
            className="nomax-btn-magnetic inline-flex min-h-[54px] shrink-0 items-center justify-center gap-2 rounded-xl bg-brand-500 px-5 py-3 text-sm font-extrabold text-white shadow-warm hover:bg-brand-600"
          >
            Commander maintenant
            <ArrowRight className="h-4 w-4" />
          </a>
        </div>
      </div>
    </Card>
  );
}
