'use client';

import { formatCiPhone } from '@boro/core';
import type { SavedAddressRecord } from '@boro/core/data';
import { Button, Card, EmptyState } from '@boro/ui';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Home, MapPin, Plus, Store, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

import { ClientAuthGate, useClientSession } from '@/components/ClientAuthGate';
import { ClientWebShell } from '@/components/ClientChrome';
import { OrderCardSkeleton } from '@/components/MotionPrimitives';
import { useClientData } from '@/providers/ClientProviders';
import { useToast } from '@/providers/ToastProvider';
import { useOrderDraftStore } from '@/stores/useOrderDraftStore';

function ClientAddressesContent() {
  const router = useRouter();
  const data = useClientData();
  const toast = useToast();
  const queryClient = useQueryClient();
  const { data: session } = useClientSession();
  const clientId = session?.user.id ?? '';
  const updateStop = useOrderDraftStore((s) => s.updateStop);

  const { data: addresses = [], isLoading } = useQuery({
    queryKey: ['saved-addresses', clientId],
    queryFn: () => data.orders.listSavedAddresses(clientId),
    enabled: Boolean(clientId),
  });

  const deleteMutation = useMutation({
    mutationFn: (addressId: string) => data.orders.deleteSavedAddress(addressId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['saved-addresses', clientId] });
      toast.info('Adresse supprimée', 'Votre carnet a été mis à jour.');
    },
  });

  const applyAddressAsStop = (addr: SavedAddressRecord, kind: 'pickup' | 'dropoff') => {
    updateStop(kind, {
      commune: addr.commune,
      landmarkText: addr.landmarkText,
      contactName: addr.contactName,
      contactPhone: addr.contactPhone,
      point: addr.point,
    });
    router.push('/accueil');
  };

  return (
    <ClientWebShell
      active="adresses"
      pageTitle="Adresses enregistrées"
      pageSubtitle="Réutilisez vos points de ramassage et destinataires fréquents en un clic."
      rightAction={
        <Link href="/adresse?pour=depart">
          <Button variant="dark" leftIcon={<Plus className="h-4 w-4" />}>
            Ajouter une adresse
          </Button>
        </Link>
      }
    >
      {isLoading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <OrderCardSkeleton />
          <OrderCardSkeleton />
          <OrderCardSkeleton />
        </div>
      ) : addresses.length === 0 ? (
        <EmptyState
          icon={<MapPin className="h-7 w-7" />}
          title="Aucune adresse enregistrée"
          description="Ajoutez votre boutique ou vos destinataires fréquents pour commander plus vite."
          action={
            <Link href="/adresse?pour=depart">
              <Button variant="primary">Ajouter une adresse</Button>
            </Link>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {addresses.map((addr) => {
            const lower = addr.label.toLowerCase();
            const Icon = lower.includes('boutique')
              ? Store
              : lower.includes('maison')
                ? Home
                : MapPin;

            return (
              <Card key={addr.id} padding="lg" className="flex flex-col justify-between gap-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-3.5 min-w-0">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-squircle bg-ink-950 text-white">
                      <Icon className="h-5 w-5" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-base font-extrabold text-ink-950">{addr.label}</p>
                      <p className="text-xs font-bold text-brand-600">{addr.commune}</p>
                      <p className="mt-1 text-sm text-ink-700">{addr.landmarkText}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    aria-label={`Supprimer ${addr.label}`}
                    onClick={() => deleteMutation.mutate(addr.id)}
                    className="rounded-lg p-1.5 text-ink-400 hover:bg-status-danger-bg hover:text-status-danger-fg"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                <div className="space-y-3 border-t border-surface-border pt-3">
                  <p className="text-xs font-medium text-ink-500">
                    {addr.contactName} · {formatCiPhone(addr.contactPhone)}
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => applyAddressAsStop(addr, 'pickup')}
                      className="rounded-xl bg-surface-muted px-2.5 py-2 text-xs font-bold text-ink-950 hover:bg-brand-50 hover:text-brand-600"
                    >
                      Utiliser en départ
                    </button>
                    <button
                      type="button"
                      onClick={() => applyAddressAsStop(addr, 'dropoff')}
                      className="rounded-xl bg-surface-muted px-2.5 py-2 text-xs font-bold text-ink-950 hover:bg-brand-50 hover:text-brand-600"
                    >
                      Utiliser en arrivée
                    </button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </ClientWebShell>
  );
}

export default function ClientAddressesPage() {
  return (
    <ClientAuthGate requireAuth redirectTo="/connexion?next=/adresses">
      <ClientAddressesContent />
    </ClientAuthGate>
  );
}
