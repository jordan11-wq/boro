'use client';

import {
  DEFAULT_PRICING,
  VEHICLE_META,
  VEHICLE_TYPES,
  computeQuote,
  formatFcfa,
  type VehicleType,
} from '@boro/core';
import { BigButton, Card, PriceTag, VehicleIllustration } from '@boro/ui';
import { CheckCircle2 } from 'lucide-react';
import { useRouter } from 'next/navigation';

import { ClientWebShell } from '@/components/ClientChrome';
import { useOrderDraftStore } from '@/stores/useOrderDraftStore';

export default function ClientVehiclePage() {
  const router = useRouter();
  const {
    pickup,
    dropoff,
    extraStops,
    distanceMeters,
    etaLabel,
    vehicleType,
    driverBoostFcfa,
    setVehicleType,
  } = useOrderDraftStore();

  const dayDate = new Date('2026-12-11T14:00:00Z');
  const selectedQuote = computeQuote(
    vehicleType,
    distanceMeters,
    { extraStops: extraStops.length, priorityFeeFcfa: driverBoostFcfa },
    dayDate,
  );

  const handleSelect = (type: VehicleType) => {
    setVehicleType(type);
  };

  return (
    <ClientWebShell
      active="accueil"
      pageTitle="Véhicules & dimensions"
      pageSubtitle={`${pickup.commune} → ${dropoff.commune} · ${selectedQuote.billedKm} km · ${etaLabel}`}
      backHref="/accueil"
    >
      <div className="mx-auto max-w-3xl space-y-6">
        {/* Liste épurée style capture Lalamove (#3) */}
        <Card padding="none" className="divide-y divide-[#F0ECE6] overflow-hidden">
          {VEHICLE_TYPES.map((type) => {
            const meta = VEHICLE_META[type];
            const isSelected = type === vehicleType;
            const fixedRule = DEFAULT_PRICING[type];
            const quote = computeQuote(
              type,
              distanceMeters,
              { extraStops: extraStops.length, priorityFeeFcfa: driverBoostFcfa },
              dayDate,
            );

            return (
              <div
                key={type}
                className={
                  isSelected
                    ? 'flex flex-wrap items-center justify-between gap-4 bg-brand-50/40 px-5 py-5 sm:px-6'
                    : 'flex flex-wrap items-center justify-between gap-4 bg-white px-5 py-5 transition-colors hover:bg-[#FAF8F5] sm:px-6'
                }
              >
                <div className="flex min-w-0 flex-1 items-center gap-4">
                  <div className="flex h-16 w-20 shrink-0 items-center justify-center rounded-2xl bg-[#FAF8F5] p-2">
                    <VehicleIllustration type={type} className="h-12 w-16" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-lg font-extrabold text-ink-950">{meta.label}</h2>
                      {isSelected && <CheckCircle2 className="h-5 w-5 text-brand-500" />}
                    </div>
                    <p className="mt-0.5 text-sm font-semibold text-ink-700">
                      {meta.maxDimensionsLabel}, jusqu&apos;à {meta.maxWeightKg} kg
                    </p>
                    <p className="mt-0.5 text-xs text-ink-500">
                      {meta.usage} · Base {formatFcfa(fixedRule.baseFcfa)} ({fixedRule.includedKm}{' '}
                      km inclus, puis {formatFcfa(fixedRule.perKmFcfa)}/km)
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  <PriceTag amountFcfa={quote.totalFcfa} size="lg" accent={isSelected} />

                  <button
                    type="button"
                    onClick={() => handleSelect(type)}
                    className={
                      isSelected
                        ? 'rounded-pill bg-brand-500 px-4 py-2 text-xs font-extrabold text-white'
                        : 'rounded-pill border border-[#DCD7CF] bg-white px-4 py-2 text-xs font-bold text-ink-950 hover:border-brand-400 hover:text-brand-600'
                    }
                  >
                    {isSelected ? 'Sélectionné' : 'Choisir'}
                  </button>
                </div>
              </div>
            );
          })}
        </Card>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <BigButton
            variant="primary"
            fullWidth={false}
            className="px-8"
            onClick={() => router.push('/accueil')}
          >
            Continuer avec {VEHICLE_META[vehicleType].label} · {formatFcfa(selectedQuote.totalFcfa)}
          </BigButton>
        </div>
      </div>
    </ClientWebShell>
  );
}
