'use client';

import { DRIVER_STATUS_LABELS, VEHICLE_META, formatCiPhone } from '@boro/core';
import { BigButton, Button, Card, PriceTag, StarRating, StatusBadge } from '@boro/ui';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, FileCheck2, ShieldAlert } from 'lucide-react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useState } from 'react';

import { AdminShell } from '@/components/AdminShell';
import { useAdminData } from '@/providers/AdminProviders';

export default function AdminDriverDetailPage() {
  const params = useParams<{ id?: string | string[] }>();
  const driverId = Array.isArray(params?.id) ? (params.id[0] ?? '') : (params?.id ?? '');
  const data = useAdminData();
  const queryClient = useQueryClient();

  const [rejectReason, setRejectReason] = useState('Photo de la CNI verso floue — merci de reprendre.');
  const [feedback, setFeedback] = useState<string | null>(null);

  const { data: driver, isLoading } = useQuery({
    queryKey: ['admin-driver', driverId],
    queryFn: () => data.drivers.getDriver(driverId),
  });

  const invalidateAll = () => {
    void queryClient.invalidateQueries({ queryKey: ['admin-driver', driverId] });
    void queryClient.invalidateQueries({ queryKey: ['admin-drivers'] });
    void queryClient.invalidateQueries({ queryKey: ['admin-drivers-pending'] });
    void queryClient.invalidateQueries({ queryKey: ['admin-drivers-validated'] });
  };

  const validateMutation = useMutation({
    mutationFn: () => data.admin.validateDriver(driverId),
    onSuccess: () => {
      invalidateAll();
      setFeedback('Livreur validé ! Il peut désormais passer En ligne.');
    },
  });

  const rejectMutation = useMutation({
    mutationFn: () => data.admin.rejectDriver(driverId, rejectReason),
    onSuccess: () => {
      invalidateAll();
      setFeedback('Dossier refusé avec motif transmis dans l’appli Livreur.');
    },
  });

  const suspendMutation = useMutation({
    mutationFn: () => data.admin.suspendDriver(driverId, rejectReason),
    onSuccess: () => {
      invalidateAll();
      setFeedback('Compte suspendu et retiré du dispatch.');
    },
  });

  if (isLoading || !driver) {
    return (
      <AdminShell active="livreurs" breadcrumb="Livreurs → Fiche" title={`Livreur #${driverId}`}>
        <Card padding="lg">
          <p className="text-sm text-ink-500">
            {isLoading ? 'Chargement de la fiche livreur…' : 'Livreur introuvable.'}
          </p>
        </Card>
      </AdminShell>
    );
  }

  return (
    <AdminShell
      active="livreurs"
      breadcrumb="Livreurs → Fiche KYC"
      title={`${driver.fullName} (#${driver.id})`}
      headerAction={
        <Link href="/livreurs">
          <Button variant="secondary">← Retour livreurs</Button>
        </Link>
      }
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[380px_1fr]">
        <Card padding="lg" className="space-y-4">
          <div className="flex items-center justify-between">
            <StatusBadge
              label={DRIVER_STATUS_LABELS[driver.status]}
              tone={
                driver.status === 'valide'
                  ? 'success'
                  : driver.status === 'en_attente'
                    ? 'warning'
                    : 'danger'
              }
            />
            <StarRating value={driver.ratingAvg} variant="pill" readOnly />
          </div>
          <div>
            <h2 className="text-xl font-extrabold text-ink-950">{driver.fullName}</h2>
            <p className="text-sm text-ink-500">
              {formatCiPhone(driver.phone)} · {driver.commune}
            </p>
          </div>
          <div className="space-y-2 border-y border-surface-border py-4 text-sm">
            <div className="flex justify-between">
              <span className="text-ink-500">Véhicule</span>
              <span className="font-bold">
                {VEHICLE_META[driver.vehicleType].label} · {driver.vehicleBrand}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-ink-500">Plaque</span>
              <span className="font-bold">{driver.plate}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-ink-500">Mobile Money</span>
              <span className="font-semibold">
                {driver.momoOperator} · {formatCiPhone(driver.momoNumber)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-ink-500">Caution déposée</span>
              <PriceTag amountFcfa={driver.depositFcfa} size="sm" />
            </div>
            <div className="flex justify-between">
              <span className="text-ink-500">Solde portefeuille</span>
              <PriceTag amountFcfa={driver.walletBalanceFcfa} size="sm" />
            </div>
          </div>

          {driver.rejectionReason && (
            <p className="rounded-xl bg-status-danger-bg px-3.5 py-2.5 text-xs font-semibold text-status-danger-fg">
              Motif actuel : {driver.rejectionReason}
            </p>
          )}

          <div className="space-y-2">
            <label htmlFor="reject-reason" className="block text-xs font-bold text-ink-700">
              Motif (en cas de refus ou suspension)
            </label>
            <input
              id="reject-reason"
              type="text"
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              className="min-h-[44px] w-full rounded-xl border border-surface-border px-3 text-xs text-ink-950"
            />
          </div>

          <div className="space-y-2.5">
            {driver.status !== 'valide' && (
              <BigButton
                variant="primary"
                loading={validateMutation.isPending}
                leftIcon={<CheckCircle2 className="h-5 w-5" />}
                onClick={() => validateMutation.mutate()}
              >
                Valider ce livreur
              </BigButton>
            )}
            {driver.status === 'en_attente' && (
              <BigButton
                variant="danger"
                loading={rejectMutation.isPending}
                leftIcon={<ShieldAlert className="h-5 w-5" />}
                onClick={() => rejectMutation.mutate()}
              >
                Refuser avec motif
              </BigButton>
            )}
            {driver.status === 'valide' && (
              <BigButton
                variant="danger"
                loading={suspendMutation.isPending}
                leftIcon={<ShieldAlert className="h-5 w-5" />}
                onClick={() => suspendMutation.mutate()}
              >
                Suspendre le compte
              </BigButton>
            )}
          </div>

          {feedback && (
            <p className="rounded-xl bg-status-success-bg px-3.5 py-2.5 text-xs font-bold text-status-success-fg">
              {feedback}
            </p>
          )}
        </Card>

        <Card padding="lg" className="space-y-4">
          <h3 className="text-base font-extrabold text-ink-950">
            Pièces justificatives (URL signées privées · {driver.documents.length}/7)
          </h3>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {driver.documents.map((doc) => (
              <div
                key={doc}
                className="flex items-center justify-between rounded-2xl border border-surface-border bg-surface-muted p-4"
              >
                <span className="flex items-center gap-2.5 text-sm font-semibold text-ink-950">
                  <FileCheck2 className="h-4 w-4 text-status-success-fg" />
                  <span>{doc}</span>
                </span>
                <span className="rounded-pill bg-surface px-2.5 py-1 text-xs font-bold text-status-success-fg">
                  Vérifiée
                </span>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </AdminShell>
  );
}
