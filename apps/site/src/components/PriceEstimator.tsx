'use client';

import {
  computeOrderPrice,
  formatFcfa,
  VEHICLE_META,
  type FixedPriceVehicleType,
} from '@boro/core';
import { Card, PriceTag } from '@boro/ui';
import { ArrowRight, Calculator, Clock } from 'lucide-react';
import { useState } from 'react';

import { SITE_LINKS } from '@/lib/links';

const SIMULATOR_VEHICLES: FixedPriceVehicleType[] = ['moto', 'tricycle', 'voiture', 'bachee'];

export function PriceEstimator() {
  const [vehicle, setVehicle] = useState<FixedPriceVehicleType>('moto');
  const [distanceKm, setDistanceKm] = useState<number>(8);
  const [nightMode, setNightMode] = useState<boolean>(false);

  const breakdown = computeOrderPrice({
    vehicleType: vehicle,
    distanceMeters: distanceKm * 1000,
    at: new Date(nightMode ? '2026-12-20T22:00:00Z' : '2026-12-20T12:00:00Z'),
  });

  return (
    <Card variant="elevated" padding="lg" className="border-ink-200 bg-white">
      <div className="mb-5 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
            <Calculator className="h-5 w-5" />
          </span>
          <div>
            <h3 className="text-lg font-extrabold text-ink-950">Estimer le prix en FCFA</h3>
            <p className="text-sm text-ink-600">Prix fixe garanti avant validation, zéro négociation</p>
          </div>
        </div>
      </div>

      <div className="space-y-5">
        <div>
          <span className="mb-2 block text-sm font-semibold text-ink-800">Véhicule</span>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {SIMULATOR_VEHICLES.map((type) => {
              const meta = VEHICLE_META[type];
              const active = vehicle === type;
              return (
                <button
                  key={type}
                  type="button"
                  onClick={() => setVehicle(type)}
                  className={`min-h-[56px] rounded-xl border px-3 py-2 text-left transition ${
                    active
                      ? 'border-brand-500 bg-brand-50 text-brand-700'
                      : 'border-ink-200 bg-white text-ink-800 hover:border-ink-300'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-sm font-bold">{meta.label}</span>
                    {!meta.mvpActive && (
                      <span className="rounded bg-ink-100 px-1.5 py-0.5 text-[10px] font-semibold text-ink-600">
                        V2
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-ink-500">Jusqu&apos;à {meta.maxWeightKg} kg</p>
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <div className="mb-2 flex items-center justify-between">
            <label htmlFor="distance-range" className="text-sm font-semibold text-ink-800">
              Distance estimée sur Abidjan
            </label>
            <span className="font-mono text-base font-bold text-ink-950">{distanceKm} km</span>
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
          <div className="mt-1 flex justify-between text-xs text-ink-500">
            <span>2 km (même commune)</span>
            <span>12 km (inter-communes)</span>
            <span>25 km (Grand Abidjan)</span>
          </div>
        </div>

        <label className="flex cursor-pointer items-center justify-between rounded-xl border border-ink-200 bg-[#FAF8F5] px-4 py-3">
          <span className="flex items-center gap-2 text-sm font-semibold text-ink-800">
            <Clock className="h-4 w-4 text-brand-600" />
            Tarif de nuit (après 21 h)
          </span>
          <input
            type="checkbox"
            checked={nightMode}
            onChange={(event) => setNightMode(event.target.checked)}
            className="h-5 w-5 accent-brand-500"
          />
        </label>

        <div className="flex flex-col justify-between gap-4 rounded-2xl bg-ink-950 p-5 text-white sm:flex-row sm:items-center">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-ink-400">
              Prix estimé ({VEHICLE_META[vehicle].label} · {breakdown.billedKm} km)
            </p>
            <div className="mt-1">
              <PriceTag amountFcfa={breakdown.totalFcfa} size="lg" className="text-white" />
            </div>
            <p className="mt-1 text-xs text-ink-300">
              Forfait {formatFcfa(breakdown.baseFcfa)} + distance {formatFcfa(breakdown.distanceFcfa)}
              {breakdown.isNight ? ` + nuit ${formatFcfa(breakdown.nightSurchargeFcfa)}` : ''}
            </p>
          </div>
          <a
            href={SITE_LINKS.clientAppUrl}
            className="inline-flex min-h-[56px] items-center justify-center gap-2 rounded-xl bg-brand-500 px-5 py-3 text-base font-bold text-white transition hover:bg-brand-600"
          >
            Commander maintenant
            <ArrowRight className="h-5 w-5" />
          </a>
        </div>
      </div>
    </Card>
  );
}
