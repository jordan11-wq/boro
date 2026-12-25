'use client';

import { formatCiPhone } from '@boro/core';
import { Button, Card, EmptyState, StatusBadge } from '@boro/ui';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2 } from 'lucide-react';
import Link from 'next/link';

import { AdminShell } from '@/components/AdminShell';
import { useAdminData } from '@/providers/AdminProviders';

export default function AdminPendingDriversPage() {
  const data = useAdminData();
  const queryClient = useQueryClient();

  const { data: pendingDrivers = [], isLoading } = useQuery({
    queryKey: ['admin-drivers-pending'],
    queryFn: () => data.drivers.listDrivers({ status: 'en_attente' }),
  });

  const validateMutation = useMutation({
    mutationFn: (driverId: string) => data.admin.validateDriver(driverId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin-drivers'] });
      void queryClient.invalidateQueries({ queryKey: ['admin-drivers-pending'] });
      void queryClient.invalidateQueries({ queryKey: ['admin-drivers-validated'] });
    },
  });

  return (
    <AdminShell
      active="livreurs"
      breadcrumb="Livreurs → Validation KYC"
      title="Livreurs en attente de validation"
      headerAction={
        <Link href="/livreurs">
          <Button variant="secondary">← Tous les livreurs</Button>
        </Link>
      }
    >
      {isLoading ? (
        <Card padding="lg">
          <p className="text-sm text-ink-500">Chargement des dossiers en attente…</p>
        </Card>
      ) : pendingDrivers.length === 0 ? (
        <EmptyState
          icon={<CheckCircle2 className="h-7 w-7" />}
          title="Tous les dossiers KYC sont traités"
          description="Aucun livreur en attente de validation pour le moment."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {pendingDrivers.map((driver) => (
            <Card key={driver.id} padding="lg" className="space-y-4">
              <div className="flex items-start justify-between">
                <div>
                  <h2 className="text-lg font-extrabold text-ink-950">{driver.fullName}</h2>
                  <p className="text-sm text-ink-500">
                    {formatCiPhone(driver.phone)} · {driver.commune}
                  </p>
                </div>
                <StatusBadge label="En attente" tone="warning" />
              </div>
              <p className="text-sm font-semibold text-ink-700">
                {driver.vehicleBrand} · {driver.plate} ·{' '}
                <span className="text-status-success-fg">
                  {driver.documents.length}/7 pièces
                </span>
              </p>
              <div className="flex flex-wrap gap-2 pt-2">
                <Link href={`/livreurs/${driver.id}`}>
                  <Button variant="dark">Vérifier les pièces</Button>
                </Link>
                <Button
                  variant="primary"
                  disabled={validateMutation.isPending}
                  onClick={() => validateMutation.mutate(driver.id)}
                >
                  Valider le compte
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </AdminShell>
  );
}
