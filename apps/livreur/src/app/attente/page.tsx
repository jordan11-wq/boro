'use client';

import { DRIVER_STATUS_LABELS } from '@boro/core';
import { BigButton, Card, StatusBadge } from '@boro/ui';
import { useQuery } from '@tanstack/react-query';
import { AlertTriangle, CheckCircle2, Clock, FileCheck2 } from 'lucide-react';
import Link from 'next/link';

import { DriverWebShell } from '@/components/DriverChrome';
import { useDriverData } from '@/providers/DriverProviders';
import { useDriverStore } from '@/stores/useDriverStore';

export default function DriverPendingValidationPage() {
  const data = useDriverData();
  const activeDriverId = useDriverStore((s) => s.activeDriverId);

  const { data: driver } = useQuery({
    queryKey: ['driver', activeDriverId],
    queryFn: () => data.drivers.getDriver(activeDriverId),
  });

  const status = driver?.status ?? 'en_attente';
  const isValidated = status === 'valide';
  const isRefused = status === 'refuse' || status === 'suspendu';

  return (
    <DriverWebShell
      active="dossier"
      pageTitle="Statut de validation KYC"
      pageSubtitle={`Dossier de ${driver?.fullName ?? 'Livreur FastLivrô'} · Bureau d'Abidjan.`}
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card variant="elevated" padding="lg" className="flex flex-col items-center text-center">
          <span
            className={
              isValidated
                ? 'flex h-16 w-16 items-center justify-center rounded-squircle bg-status-success-bg text-status-success-fg'
                : isRefused
                  ? 'flex h-16 w-16 items-center justify-center rounded-squircle bg-status-danger-bg text-status-danger-fg'
                  : 'flex h-16 w-16 items-center justify-center rounded-squircle bg-status-warning-bg text-status-warning-fg'
            }
          >
            {isValidated ? (
              <CheckCircle2 className="h-8 w-8" />
            ) : isRefused ? (
              <AlertTriangle className="h-8 w-8" />
            ) : (
              <Clock className="h-8 w-8" />
            )}
          </span>
          <div className="mt-4">
            <StatusBadge
              label={DRIVER_STATUS_LABELS[status]}
              tone={isValidated ? 'success' : isRefused ? 'danger' : 'warning'}
            />
          </div>
          <h2 className="mt-3 text-xl font-extrabold text-ink-950">
            {isValidated
              ? 'Votre compte est validé !'
              : isRefused
                ? 'Correction requise sur votre dossier'
                : 'Dossier bien reçu !'}
          </h2>
          <p className="mt-1.5 text-sm text-ink-500">
            {isValidated
              ? 'Vous pouvez passer En ligne dès maintenant et recevoir vos premières courses à Abidjan.'
              : isRefused
                ? `Motif indiqué par l'équipe : ${driver?.rejectionReason ?? 'Pièce justificative non conforme.'}`
                : "Notre équipe vérifie vos documents (selfie, CNI, permis, carte grise) sous 24 h avant votre session d'accueil au bureau d'Abidjan."}
          </p>
        </Card>

        <Card padding="lg" className="flex flex-col justify-between space-y-4">
          <div className="space-y-2.5">
            <p className="flex items-center gap-2 text-base font-extrabold text-ink-950">
              <FileCheck2 className="h-5 w-5 text-status-success-fg" />
              <span>Pièces envoyées ({driver?.documents.length ?? 7}/7)</span>
            </p>
            <ul className="space-y-1 text-xs text-ink-700">
              {(driver?.documents ?? []).map((doc) => (
                <li key={doc}>• {doc}</li>
              ))}
            </ul>
          </div>
          <div className="space-y-2.5">
            <Link href="/inscription?etape=3" className="block">
              <BigButton variant="secondary">Modifier un document</BigButton>
            </Link>
            <Link href="/" className="block">
              <BigButton variant="dark">Retourner au cockpit</BigButton>
            </Link>
          </div>
        </Card>
      </div>
    </DriverWebShell>
  );
}
