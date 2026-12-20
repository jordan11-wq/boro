'use client';

import {
  DRIVER_STATUS_LABELS,
  VEHICLE_META,
  formatCiPhone,
  formatFcfa,
} from '@boro/core';
import { BigButton, Card, StarRating, StatusBadge } from '@boro/ui';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Bike, HelpCircle, LogOut, ShieldCheck, Users } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

import { DriverWebShell } from '@/components/DriverChrome';
import { useDriverData } from '@/providers/DriverProviders';
import { useDriverStore } from '@/stores/useDriverStore';

const STATUS_TONE = {
  valide: 'success',
  en_attente: 'warning',
  refuse: 'danger',
  suspendu: 'danger',
} as const;

export default function DriverProfilePage() {
  const router = useRouter();
  const data = useDriverData();
  const queryClient = useQueryClient();
  const { activeDriverId, setActiveDriverId } = useDriverStore();

  const { data: driver } = useQuery({
    queryKey: ['driver', activeDriverId],
    queryFn: () => data.drivers.getDriver(activeDriverId),
  });

  const { data: allDrivers = [] } = useQuery({
    queryKey: ['demo-drivers-list'],
    queryFn: () => data.drivers.listDrivers(),
  });

  const signOutMutation = useMutation({
    mutationFn: () => data.auth.signOut('livreur'),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['driver-session'] });
      router.push('/connexion');
    },
  });

  const driverName = driver?.fullName ?? 'Kouassi Konan';
  const initials = driverName
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');

  return (
    <DriverWebShell
      active="profil"
      pageTitle="Mon profil livreur"
      pageSubtitle="Véhicule, pièces validées et paramètres compte."
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card padding="lg" className="space-y-4">
          <div className="flex items-center gap-4">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-ink-950 text-xl font-extrabold text-white">
              {initials}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <p className="truncate text-lg font-extrabold text-ink-950">{driverName}</p>
                <StarRating value={driver?.ratingAvg ?? 4.9} variant="pill" readOnly />
              </div>
              <p className="text-sm text-ink-500">
                {formatCiPhone(driver?.phone ?? '+2250779341208')}
              </p>
              <div className="mt-1.5">
                <StatusBadge
                  label={DRIVER_STATUS_LABELS[driver?.status ?? 'valide']}
                  tone={STATUS_TONE[driver?.status ?? 'valide']}
                />
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-2xl bg-surface-muted p-4">
            <span className="flex h-10 w-10 items-center justify-center rounded-squircle bg-ink-950 text-white">
              <Bike className="h-5 w-5" />
            </span>
            <div>
              <p className="text-sm font-extrabold text-ink-950">
                {driver?.vehicleBrand ?? 'Yamaha Crux'} ·{' '}
                {VEHICLE_META[driver?.vehicleType ?? 'moto'].label}
              </p>
              <p className="text-xs text-ink-500">
                Plaque {driver?.plate ?? '4821 CI 01'} · Commune {driver?.commune ?? 'Marcory'}
              </p>
            </div>
          </div>

          <p className="flex items-center gap-2 text-xs font-semibold text-status-success-fg">
            <ShieldCheck className="h-4 w-4" />
            <span>
              Taux d&apos;acceptation : {driver?.acceptanceRate ?? 96} % · Caution :{' '}
              {formatFcfa(driver?.depositFcfa ?? 15000)}
            </span>
          </p>

          {data.mode === 'mock' && allDrivers.length > 0 && (
            <div className="space-y-2 border-t border-surface-border pt-4">
              <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-ink-500">
                <Users className="h-3.5 w-3.5" />
                Changer de livreur (mode démo)
              </p>
              <div className="flex flex-wrap gap-1.5">
                {allDrivers.slice(0, 6).map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => setActiveDriverId(d.id)}
                    className={
                      d.id === activeDriverId
                        ? 'rounded-pill bg-ink-950 px-3 py-1.5 text-xs font-bold text-white'
                        : 'rounded-pill border border-surface-border bg-surface-muted px-3 py-1.5 text-xs font-semibold text-ink-700 hover:bg-ink-100'
                    }
                  >
                    {d.fullName.split(' ')[0]} ({DRIVER_STATUS_LABELS[d.status]})
                  </button>
                ))}
              </div>
            </div>
          )}
        </Card>

        <Card padding="lg" className="flex flex-col justify-between gap-4">
          <div className="space-y-2">
            <h2 className="text-base font-extrabold text-ink-950">
              Assistance &amp; réglages Android
            </h2>
            <p className="text-sm text-ink-500">
              Besoin d&apos;aide pour recevoir les sonneries écran verrouillé sur Tecno, Infinix ou
              Xiaomi ? Consultez le guide dédié ou contactez le dispatch.
            </p>
          </div>
          <div className="space-y-3">
            <Link href="/aide" className="block">
              <BigButton variant="secondary" leftIcon={<HelpCircle className="h-5 w-5" />}>
                Aide livreur &amp; batterie Android
              </BigButton>
            </Link>
            <BigButton
              variant="outline"
              loading={signOutMutation.isPending}
              leftIcon={<LogOut className="h-5 w-5" />}
              onClick={() => signOutMutation.mutate()}
            >
              Se déconnecter
            </BigButton>
          </div>
        </Card>
      </div>
    </DriverWebShell>
  );
}
