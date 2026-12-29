'use client';

import {
  PRIORITY_FEE_OPTIONS,
  VEHICLE_META,
  VEHICLE_TYPES,
  computeQuote,
  formatFcfa,
  type VehicleType,
} from '@boro/core';
import { PriceTag, VehicleIllustration } from '@boro/ui';
import { ArrowRight, Calculator, Clock } from 'lucide-react';
import { useState } from 'react';

import { SITE_LINKS } from '@/lib/links';

const SIMULATOR_VEHICLES: readonly VehicleType[] = VEHICLE_TYPES;

export function PriceEstimator() {
  const [vehicle, setVehicle] = useState<VehicleType>('moto');
  const [distanceKm, setDistanceKm] = useState<number>(8);
  const [nightMode, setNightMode] = useState<boolean>(false);
  const [boostFcfa, setBoostFcfa] = useState<number>(0);

  const breakdown = computeQuote(
    vehicle,
    distanceKm * 1000,
    { priorityFeeFcfa: boostFcfa },
    new Date(nightMode ? '2026-12-20T23:00:00Z' : '2026-12-20T12:00:00Z'),
  );

  return (
    <div
      className="rounded-[14px] border p-5 sm:p-7"
      style={{
        borderColor: 'var(--border)',
        backgroundColor: 'var(--surface)',
        color: 'var(--text)',
      }}
    >
      <div className="mb-5 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span
            className="flex h-10 w-10 items-center justify-center rounded-xl"
            style={{ backgroundColor: 'var(--surface-tint-b)', color: 'var(--brand-text)' }}
          >
            <Calculator className="h-5 w-5" />
          </span>
          <div>
            <h3 className="text-lg font-bold" style={{ color: 'var(--text)' }}>
              Estimer le prix en FCFA
            </h3>
            <p className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
              Prix fixe garanti avant validation, zéro négociation
            </p>
          </div>
        </div>
        <span
          className="hidden rounded-full px-2.5 py-1 text-[11px] font-bold sm:inline-flex"
          style={{ backgroundColor: 'var(--surface-tint-a)', color: 'var(--role-a)' }}
        >
          Tarif direct
        </span>
      </div>

      <div className="space-y-4">
        <div>
          <span
            className="mb-2 block text-xs font-bold uppercase tracking-wider"
            style={{ color: 'var(--text-secondary)' }}
          >
            1. Choisissez votre véhicule
          </span>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
            {SIMULATOR_VEHICLES.map((type) => {
              const meta = VEHICLE_META[type];
              const active = vehicle === type;
              return (
                <button
                  key={type}
                  type="button"
                  onClick={() => setVehicle(type)}
                  className="nomax-btn flex min-h-[96px] flex-col items-center justify-center rounded-xl border p-2.5 text-center"
                  style={{
                    borderColor: active ? 'var(--brand)' : 'var(--border)',
                    borderWidth: active ? '2px' : '1px',
                    backgroundColor: active ? 'var(--surface-tint-b)' : 'var(--surface)',
                    color: 'var(--text)',
                  }}
                >
                  <VehicleIllustration type={type} className="h-10 w-14" />
                  <span className="mt-1 text-xs font-bold">{meta.label}</span>
                  <span className="text-[10px]" style={{ color: 'var(--text-secondary)' }}>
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
              className="text-xs font-bold uppercase tracking-wider"
              style={{ color: 'var(--text-secondary)' }}
            >
              2. Distance estimée sur Abidjan
            </label>
            <span
              className="rounded-full px-2.5 py-0.5 font-mono text-sm font-bold"
              style={{ backgroundColor: 'var(--surface-muted)', color: 'var(--text)' }}
            >
              {distanceKm} km
            </span>
          </div>
          <input
            id="distance-range"
            type="range"
            min={2}
            max={35}
            step={1}
            value={distanceKm}
            onChange={(event) => setDistanceKm(Number(event.target.value))}
            className="h-2.5 w-full cursor-pointer accent-[#F05A28]"
          />
          <div className="mt-1 flex justify-between text-[11px]" style={{ color: 'var(--text-secondary)' }}>
            <span>2 km (même commune)</span>
            <span>15 km (inter-communes)</span>
            <span>35 km (Grand Abidjan)</span>
          </div>
        </div>

        <div className="grid gap-2.5 sm:grid-cols-2">
          <label
            className="flex min-h-[46px] cursor-pointer items-center justify-between rounded-xl border px-3.5 py-2"
            style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface-muted)' }}
          >
            <span className="flex items-center gap-2 text-xs font-semibold" style={{ color: 'var(--text)' }}>
              <Clock className="h-4 w-4" style={{ color: 'var(--brand-text)' }} />
              Course de nuit (22 h – 6 h · +20 %)
            </span>
            <input
              type="checkbox"
              checked={nightMode}
              onChange={(event) => setNightMode(event.target.checked)}
              className="h-4 w-4 accent-[#F05A28]"
            />
          </label>

          <div
            className="flex min-h-[46px] items-center justify-between gap-1 rounded-xl border px-2 py-1.5"
            style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface-muted)' }}
          >
            {PRIORITY_FEE_OPTIONS.map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => setBoostFcfa(opt)}
                className="min-h-[36px] flex-1 rounded-lg font-mono text-[11px] font-bold transition"
                style={{
                  backgroundColor: boostFcfa === opt ? 'var(--btn-bg)' : 'transparent',
                  color: boostFcfa === opt ? '#FFFFFF' : 'var(--text-secondary)',
                }}
              >
                {opt === 0 ? 'Base' : `+${opt}`}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col justify-between gap-4 rounded-xl bg-[#0F172A] p-5 text-white sm:flex-row sm:items-center">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-white/65">
              Prix estimé ({VEHICLE_META[vehicle].label} · {breakdown.billedKm} km)
            </p>
            <div className="mt-1">
              <PriceTag amountFcfa={breakdown.totalFcfa} size="lg" className="text-white" />
            </div>
            <p className="mt-1 text-xs text-white/75">
              Course {formatFcfa(breakdown.coursePriceFcfa)}
              {breakdown.isNight ? ` + nuit ${formatFcfa(breakdown.nightSurchargeFcfa)}` : ''}
              {breakdown.priorityFeeFcfa > 0
                ? ` + priorité ${formatFcfa(breakdown.priorityFeeFcfa)}`
                : ''}
            </p>
          </div>
          <a
            href={SITE_LINKS.clientOrderUrl}
            className="nomax-btn inline-flex min-h-[48px] shrink-0 items-center justify-center gap-2 rounded-xl px-5 text-sm font-bold text-white"
            style={{ backgroundColor: 'var(--btn-bg)' }}
          >
            <span>Commander maintenant</span>
            <ArrowRight className="nomax-arrow h-4 w-4" aria-hidden="true" />
          </a>
        </div>
      </div>
    </div>
  );
}
