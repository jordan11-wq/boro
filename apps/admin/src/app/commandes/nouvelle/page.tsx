'use client';

import {
  VEHICLE_META,
  computeOrderPrice,
  formatFcfa,
  type FixedPriceVehicleType,
} from '@boro/core';
import { BigButton, Card, PhoneInput, PriceTag } from '@boro/ui';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';

import { AdminShell } from '@/components/AdminShell';
import { useAdminData } from '@/providers/AdminProviders';

const COMMUNES = [
  'Marcory',
  'Cocody',
  'Plateau',
  'Treichville',
  'Koumassi',
  'Port-Bouët',
  'Yopougon',
  'Adjamé',
  'Abobo',
];

export default function AdminNewOrderPage() {
  const router = useRouter();
  const data = useAdminData();
  const queryClient = useQueryClient();

  const [senderName, setSenderName] = useState('Aminata Touré');
  const [senderPhone, setSenderPhone] = useState('07 08 45 21 90');
  const [receiverName, setReceiverName] = useState('Yao Serge');
  const [receiverPhone, setReceiverPhone] = useState('05 44 12 89 33');
  const [pickupCommune, setPickupCommune] = useState('Marcory');
  const [pickupLandmark, setPickupLandmark] = useState('Zone 4, face pharmacie des Lagunes');
  const [dropoffCommune, setDropoffCommune] = useState('Cocody');
  const [dropoffLandmark, setDropoffLandmark] = useState('Angré 8e Tranche, carrefour Gestoci');
  const [distanceKm, setDistanceKm] = useState(10);
  const [vehicleType, setVehicleType] = useState<FixedPriceVehicleType>('moto');
  const [codAmountFcfa, setCodAmountFcfa] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const quote = computeOrderPrice({
    vehicleType,
    distanceMeters: Math.max(1, distanceKm) * 1000,
    options: { codAmountFcfa },
    at: new Date(),
  });

  const createMutation = useMutation({
    mutationFn: () =>
      data.orders.createOrder({
        clientId: 'CLI-101',
        vehicleType,
        distanceMeters: Math.max(1, distanceKm) * 1000,
        durationSeconds: Math.max(600, distanceKm * 150),
        pickup: {
          commune: pickupCommune,
          landmarkText: pickupLandmark.trim(),
          contactName: senderName.trim(),
          contactPhone: senderPhone,
          point: { lat: 5.3018, lng: -3.9962 },
        },
        dropoff: {
          commune: dropoffCommune,
          landmarkText: dropoffLandmark.trim(),
          contactName: receiverName.trim(),
          contactPhone: receiverPhone,
          point: { lat: 5.3885, lng: -3.9871 },
        },
        paymentMethod: 'especes',
        payer: 'expediteur',
        category: 'Commande téléphone',
        options: { codAmountFcfa },
      }),
    onSuccess: (created) => {
      void queryClient.invalidateQueries({ queryKey: ['admin-orders'] });
      router.push(`/commandes/${created.publicRef}`);
    },
    onError: (err) => {
      setError(err instanceof Error ? err.message : 'Vérifiez les champs saisis (+225 requis).');
    },
  });

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    createMutation.mutate();
  };

  return (
    <AdminShell
      active="commandes"
      breadcrumb="Commandes → Création téléphone / WhatsApp"
      title="Nouvelle commande opérateur"
    >
      <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_360px]">
        <Card padding="lg" className="space-y-4">
          <h2 className="text-base font-extrabold text-ink-950">Saisie opérateur dispatch</h2>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor="sender-name" className="block text-sm font-semibold text-ink-950">
                Nom expéditeur
              </label>
              <input
                id="sender-name"
                type="text"
                value={senderName}
                onChange={(e) => setSenderName(e.target.value)}
                className="min-h-[50px] w-full rounded-2xl border border-surface-border px-4 text-sm"
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="receiver-name" className="block text-sm font-semibold text-ink-950">
                Nom destinataire
              </label>
              <input
                id="receiver-name"
                type="text"
                value={receiverName}
                onChange={(e) => setReceiverName(e.target.value)}
                className="min-h-[50px] w-full rounded-2xl border border-surface-border px-4 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <PhoneInput
              id="sender-phone"
              label="Téléphone expéditeur"
              value={senderPhone}
              onChange={(e) => setSenderPhone(e.target.value)}
            />
            <PhoneInput
              id="receiver-phone"
              label="Téléphone destinataire"
              value={receiverPhone}
              onChange={(e) => setReceiverPhone(e.target.value)}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor="pickup-commune" className="block text-sm font-semibold text-ink-950">
                Commune départ
              </label>
              <select
                id="pickup-commune"
                value={pickupCommune}
                onChange={(e) => setPickupCommune(e.target.value)}
                className="min-h-[50px] w-full rounded-2xl border border-surface-border bg-surface px-4 text-sm"
              >
                {COMMUNES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <label htmlFor="dropoff-commune" className="block text-sm font-semibold text-ink-950">
                Commune arrivée
              </label>
              <select
                id="dropoff-commune"
                value={dropoffCommune}
                onChange={(e) => setDropoffCommune(e.target.value)}
                className="min-h-[50px] w-full rounded-2xl border border-surface-border bg-surface px-4 text-sm"
              >
                {COMMUNES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor="pickup-addr" className="block text-sm font-semibold text-ink-950">
                Repère départ
              </label>
              <input
                id="pickup-addr"
                type="text"
                value={pickupLandmark}
                onChange={(e) => setPickupLandmark(e.target.value)}
                className="min-h-[50px] w-full rounded-2xl border border-surface-border px-4 text-sm"
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="dropoff-addr" className="block text-sm font-semibold text-ink-950">
                Repère arrivée
              </label>
              <input
                id="dropoff-addr"
                type="text"
                value={dropoffLandmark}
                onChange={(e) => setDropoffLandmark(e.target.value)}
                className="min-h-[50px] w-full rounded-2xl border border-surface-border px-4 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <label htmlFor="vehicle-select" className="block text-sm font-semibold text-ink-950">
                Véhicule
              </label>
              <select
                id="vehicle-select"
                value={vehicleType}
                onChange={(e) => setVehicleType(e.target.value as FixedPriceVehicleType)}
                className="min-h-[50px] w-full rounded-2xl border border-surface-border bg-surface px-4 text-sm"
              >
                <option value="moto">Moto</option>
                <option value="tricycle">Tricycle</option>
                <option value="voiture">Voiture</option>
                <option value="bachee">Bâchée</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <label htmlFor="distance-km" className="block text-sm font-semibold text-ink-950">
                Distance estimée (km)
              </label>
              <input
                id="distance-km"
                type="number"
                min={1}
                max={60}
                value={distanceKm}
                onChange={(e) => setDistanceKm(Number(e.target.value || 1))}
                className="min-h-[50px] w-full rounded-2xl border border-surface-border px-4 text-sm tabular-nums"
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="cod-fcfa" className="block text-sm font-semibold text-ink-950">
                Encaissement COD (FCFA)
              </label>
              <input
                id="cod-fcfa"
                type="number"
                min={0}
                step={500}
                value={codAmountFcfa || ''}
                onChange={(e) => setCodAmountFcfa(Number(e.target.value || 0))}
                placeholder="0"
                className="min-h-[50px] w-full rounded-2xl border border-surface-border px-4 text-sm tabular-nums"
              />
            </div>
          </div>
        </Card>

        <Card padding="lg" className="h-fit space-y-4">
          <h2 className="text-base font-extrabold text-ink-950">Devis serveur (@boro/core)</h2>
          <div className="space-y-2 border-y border-surface-border py-4 text-sm">
            <div className="flex justify-between">
              <span className="text-ink-500">
                {VEHICLE_META[vehicleType].label} · {quote.billedKm} km
              </span>
              <PriceTag amountFcfa={quote.totalFcfa} size="lg" accent />
            </div>
            <div className="flex justify-between text-xs text-ink-500">
              <span>Commission Nomax ({quote.commissionPct} %)</span>
              <span className="font-semibold tabular-nums">{formatFcfa(quote.commissionFcfa)}</span>
            </div>
            <div className="flex justify-between text-xs text-ink-500">
              <span>Gain net livreur</span>
              <span className="font-semibold tabular-nums">
                {formatFcfa(quote.driverEarningFcfa)}
              </span>
            </div>
          </div>

          {error && (
            <p
              role="alert"
              className="rounded-xl bg-status-danger-bg px-3 py-2 text-xs font-semibold text-status-danger-fg"
            >
              {error}
            </p>
          )}

          <BigButton type="submit" variant="primary" loading={createMutation.isPending}>
            Créer et lancer le dispatch
          </BigButton>
        </Card>
      </form>
    </AdminShell>
  );
}
