'use client';

import { VEHICLE_META, VEHICLE_TYPES, type VehicleType } from '@boro/core';
import type { DriverRecord } from '@boro/core/data';
import { BigButton, Card, PhoneInput, PhotoCapture } from '@boro/ui';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useState } from 'react';

import { DriverWebShell } from '@/components/DriverChrome';
import { useDriverData } from '@/providers/DriverProviders';
import { useDriverStore } from '@/stores/useDriverStore';

const STEPS_META = [
  { step: 1, title: 'Identité', subtitle: 'Nom complet et commune de travail' },
  { step: 2, title: 'Selfie en direct', subtitle: 'Caméra directe obligatoire (galerie interdite)' },
  { step: 3, title: 'Pièce d’identité', subtitle: 'CNI ou passeport recto / verso' },
  { step: 4, title: 'Permis de conduire', subtitle: 'Photo lisible de votre permis en cours de validité' },
  { step: 5, title: 'Votre véhicule', subtitle: 'Type, marque, plaque, photos, carte grise et assurance' },
  { step: 6, title: 'Mobile Money', subtitle: 'Numéro Wave ou Orange Money pour vos retraits quotidiens' },
  { step: 7, title: 'Contact d’urgence', subtitle: 'Proche à prévenir en cas d’incident sur la route' },
] as const;

const MOMO_OPERATORS: readonly DriverRecord['momoOperator'][] = [
  'Wave',
  'Orange Money',
  'MTN MoMo',
  'Moov Money',
];

function DriverOnboardingContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const parsed = Number(searchParams.get('etape') ?? '1');
  const step = Number.isInteger(parsed) && parsed >= 1 && parsed <= 7 ? parsed : 1;
  const currentMeta = STEPS_META[step - 1] ?? STEPS_META[0];

  const data = useDriverData();
  const queryClient = useQueryClient();
  const { onboarding, updateOnboarding, toggleDocument, setActiveDriverId } = useDriverStore();
  const [error, setError] = useState<string | null>(null);

  const submitMutation = useMutation({
    mutationFn: () =>
      data.drivers.submitOnboarding({
        fullName: onboarding.fullName.trim(),
        phone: onboarding.phone,
        commune: onboarding.commune,
        vehicleType: onboarding.vehicleType,
        vehicleBrand: onboarding.vehicleBrand.trim(),
        plate: onboarding.plate.trim(),
        momoOperator: onboarding.momoOperator,
        momoNumber: onboarding.momoNumber,
        emergencyName: onboarding.emergencyName.trim(),
        emergencyPhone: onboarding.emergencyPhone,
      }),
    onSuccess: (created) => {
      setActiveDriverId(created.id);
      void queryClient.invalidateQueries({ queryKey: ['driver'] });
      void queryClient.invalidateQueries({ queryKey: ['demo-drivers-list'] });
      router.push('/attente');
    },
    onError: (err) => {
      setError(err instanceof Error ? err.message : 'Vérifiez vos informations (+225 requis).');
    },
  });

  const handleNext = () => {
    setError(null);
    if (step < 7) {
      router.push(`/inscription?etape=${step + 1}`);
      return;
    }
    submitMutation.mutate();
  };

  return (
    <DriverWebShell
      active="dossier"
      pageTitle={`Mon dossier livreur · Étape ${step}/7`}
      pageSubtitle={currentMeta.subtitle}
      rightAction={
        <span className="rounded-pill bg-ink-950 px-3.5 py-1.5 text-xs font-bold text-white tabular-nums">
          {Math.round((step / 7) * 100)} % complété
        </span>
      }
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[280px_1fr]">
        <Card padding="md" className="h-fit space-y-1.5">
          {STEPS_META.map((s) => {
            const isCurrent = s.step === step;
            const isDone = s.step < step;
            return (
              <Link
                key={s.step}
                href={`/inscription?etape=${s.step}`}
                className={
                  isCurrent
                    ? 'flex items-center gap-3 rounded-xl bg-brand-50 px-3 py-2.5 text-sm font-bold text-brand-600'
                    : 'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-ink-700 hover:bg-surface-muted'
                }
              >
                <span
                  className={
                    isCurrent
                      ? 'flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-500 text-xs font-bold text-white'
                      : isDone
                        ? 'flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-ink-950 text-xs font-bold text-white'
                        : 'flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-surface-muted text-xs font-bold text-ink-500'
                  }
                >
                  {s.step}
                </span>
                <span className="truncate">{s.title}</span>
              </Link>
            );
          })}
        </Card>

        <Card variant="elevated" padding="lg" className="space-y-5">
          <h2 className="text-xl font-extrabold text-ink-950">{currentMeta.title}</h2>

          {step === 1 && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label htmlFor="driver-name" className="block text-sm font-semibold text-ink-950">
                  Nom et prénoms (comme sur la CNI)
                </label>
                <input
                  id="driver-name"
                  type="text"
                  value={onboarding.fullName}
                  onChange={(e) => updateOnboarding({ fullName: e.target.value })}
                  className="min-h-[52px] w-full rounded-2xl border border-surface-border px-4 text-sm text-ink-950 focus:border-brand-500 focus:outline-none"
                />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="driver-zone" className="block text-sm font-semibold text-ink-950">
                  Commune de départ habituelle
                </label>
                <select
                  id="driver-zone"
                  value={onboarding.commune}
                  onChange={(e) => updateOnboarding({ commune: e.target.value })}
                  className="min-h-[52px] w-full rounded-2xl border border-surface-border bg-surface px-4 text-sm text-ink-950 focus:border-brand-500 focus:outline-none"
                >
                  <option>Marcory</option>
                  <option>Koumassi</option>
                  <option>Treichville</option>
                  <option>Port-Bouët</option>
                  <option>Cocody</option>
                  <option>Adjamé</option>
                  <option>Yopougon</option>
                  <option>Abobo</option>
                </select>
              </div>
              <div className="sm:col-span-2">
                <PhoneInput
                  id="driver-phone"
                  label="Votre numéro +225 principal"
                  value={onboarding.phone}
                  onChange={(e) => updateOnboarding({ phone: e.target.value })}
                />
              </div>
            </div>
          )}

          {step === 2 && (
            <PhotoCapture
              label="Prendre un selfie maintenant"
              hint="Caméra directe uniquement — visage bien éclairé sans casque ni lunettes"
              required
              captured={Boolean(onboarding.capturedDocs.selfie)}
              onCapture={() => toggleDocument('selfie')}
            />
          )}

          {step === 3 && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <PhotoCapture
                label="CNI / Passeport — Recto"
                required
                captured={Boolean(onboarding.capturedDocs.cniRecto)}
                onCapture={() => toggleDocument('cniRecto')}
              />
              <PhotoCapture
                label="CNI / Passeport — Verso"
                required
                captured={Boolean(onboarding.capturedDocs.cniVerso)}
                onCapture={() => toggleDocument('cniVerso')}
              />
            </div>
          )}

          {step === 4 && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <PhotoCapture
                label="Permis de conduire — Recto"
                required
                captured={Boolean(onboarding.capturedDocs.permisRecto)}
                onCapture={() => toggleDocument('permisRecto')}
              />
              <PhotoCapture
                label="Permis de conduire — Verso"
                required
                captured={Boolean(onboarding.capturedDocs.permisVerso)}
                onCapture={() => toggleDocument('permisVerso')}
              />
            </div>
          )}

          {step === 5 && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="space-y-1.5">
                  <label htmlFor="vehicle-type" className="block text-sm font-semibold text-ink-950">
                    Type de véhicule
                  </label>
                  <select
                    id="vehicle-type"
                    value={onboarding.vehicleType}
                    onChange={(e) =>
                      updateOnboarding({ vehicleType: e.target.value as VehicleType })
                    }
                    className="min-h-[52px] w-full rounded-2xl border border-surface-border bg-surface px-3.5 text-sm"
                  >
                    {VEHICLE_TYPES.map((vt) => (
                      <option key={vt} value={vt}>
                        {VEHICLE_META[vt].label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="brand" className="block text-sm font-semibold text-ink-950">
                    Marque / Modèle
                  </label>
                  <input
                    id="brand"
                    type="text"
                    value={onboarding.vehicleBrand}
                    onChange={(e) => updateOnboarding({ vehicleBrand: e.target.value })}
                    className="min-h-[52px] w-full rounded-2xl border border-surface-border px-3.5 text-sm"
                  />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="plate" className="block text-sm font-semibold text-ink-950">
                    Plaque
                  </label>
                  <input
                    id="plate"
                    type="text"
                    value={onboarding.plate}
                    onChange={(e) => updateOnboarding({ plate: e.target.value })}
                    className="min-h-[52px] w-full rounded-2xl border border-surface-border px-3.5 text-sm"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <PhotoCapture
                  label="Photo véhicule"
                  required
                  captured={Boolean(onboarding.capturedDocs.vehicule)}
                  onCapture={() => toggleDocument('vehicule')}
                />
                <PhotoCapture
                  label="Carte grise"
                  required
                  captured={Boolean(onboarding.capturedDocs.carteGrise)}
                  onCapture={() => toggleDocument('carteGrise')}
                />
                <PhotoCapture
                  label="Assurance"
                  required
                  captured={Boolean(onboarding.capturedDocs.assurance)}
                  onCapture={() => toggleDocument('assurance')}
                />
              </div>
            </div>
          )}

          {step === 6 && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                {MOMO_OPERATORS.map((op) => {
                  const selected = onboarding.momoOperator === op;
                  return (
                    <button
                      key={op}
                      type="button"
                      onClick={() => updateOnboarding({ momoOperator: op })}
                      className={
                        selected
                          ? 'rounded-2xl bg-ink-950 px-4 py-3 text-center text-sm font-bold text-white'
                          : 'rounded-2xl border border-surface-border bg-surface-muted px-4 py-3 text-center text-sm font-semibold text-ink-700 hover:bg-ink-100'
                      }
                    >
                      {op}
                    </button>
                  );
                })}
              </div>
              <PhoneInput
                id="momo-number"
                label="Numéro Mobile Money"
                value={onboarding.momoNumber}
                onChange={(e) => updateOnboarding({ momoNumber: e.target.value })}
              />
            </div>
          )}

          {step === 7 && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label
                  htmlFor="emergency-name"
                  className="block text-sm font-semibold text-ink-950"
                >
                  Nom du contact d&apos;urgence
                </label>
                <input
                  id="emergency-name"
                  type="text"
                  value={onboarding.emergencyName}
                  onChange={(e) => updateOnboarding({ emergencyName: e.target.value })}
                  className="min-h-[52px] w-full rounded-2xl border border-surface-border px-4 text-sm"
                />
              </div>
              <PhoneInput
                id="emergency-phone"
                label="Téléphone du proche"
                value={onboarding.emergencyPhone}
                onChange={(e) => updateOnboarding({ emergencyPhone: e.target.value })}
              />
            </div>
          )}

          {error && (
            <p
              role="alert"
              className="rounded-xl bg-status-danger-bg px-3.5 py-2.5 text-xs font-semibold text-status-danger-fg"
            >
              {error}
            </p>
          )}

          <div className="max-w-md pt-2">
            <BigButton
              variant="primary"
              loading={submitMutation.isPending}
              onClick={handleNext}
            >
              {step < 7 ? `Enregistrer et passer à l'étape ${step + 1}` : 'Soumettre mon dossier'}
            </BigButton>
          </div>
        </Card>
      </div>
    </DriverWebShell>
  );
}

export default function DriverOnboardingPage() {
  return (
    <Suspense fallback={<div className="p-6 text-center text-sm text-ink-500">Chargement…</div>}>
      <DriverOnboardingContent />
    </Suspense>
  );
}
