'use client';

import { ACCOUNT_TYPE_LABELS, formatCiPhone, formatFcfa } from '@boro/core';
import { BigButton, Card, StatusBadge } from '@boro/ui';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Banknote, ChevronRight, HelpCircle, LogOut, MapPin, Wallet } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

import { ClientAuthGate, getClientInitials, useClientSession } from '@/components/ClientAuthGate';
import { ClientWebShell } from '@/components/ClientChrome';
import { useClientData } from '@/providers/ClientProviders';

function ClientProfileContent() {
  const router = useRouter();
  const data = useClientData();
  const queryClient = useQueryClient();
  const { data: session } = useClientSession();
  const profile = session?.user;
  const clientId = profile?.id ?? '';

  const { data: wallet } = useQuery({
    queryKey: ['wallet', clientId],
    queryFn: () => data.wallet.getWallet(clientId),
    enabled: Boolean(clientId),
  });

  const { data: addresses = [] } = useQuery({
    queryKey: ['saved-addresses', clientId],
    queryFn: () => data.orders.listSavedAddresses(clientId),
    enabled: Boolean(clientId),
  });

  const signOutMutation = useMutation({
    mutationFn: () => data.auth.signOut('client'),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['client-session'] });
      router.push('/connexion');
    },
  });

  const links = [
    {
      label: 'Mon portefeuille',
      subtitle: `${formatFcfa(wallet?.balanceFcfa ?? 0)} disponibles`,
      href: '/portefeuille',
      icon: Wallet,
    },
    {
      label: 'Option vendeurs (encaissements)',
      subtitle: 'Suivi des colis avec paiement à la livraison',
      href: '/pro/encaissements',
      icon: Banknote,
    },
    {
      label: 'Adresses enregistrées',
      subtitle: `${addresses.length} adresse${addresses.length > 1 ? 's' : ''} favorite${addresses.length > 1 ? 's' : ''}`,
      href: '/adresses',
      icon: MapPin,
    },
    {
      label: 'Aide & support WhatsApp',
      subtitle: 'Réponse rapide Abidjan',
      href: '/aide',
      icon: HelpCircle,
    },
  ];

  return (
    <ClientWebShell
      active="profil"
      pageTitle="Mon profil"
      pageSubtitle="Vos informations, adresses et préférences FastLivrô"
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[360px_1fr]">
        <Card padding="lg" className="space-y-4">
          <div className="flex items-center gap-4">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-ink-950 text-xl font-extrabold text-white">
              {getClientInitials(profile)}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <p className="truncate text-lg font-extrabold text-ink-950">
                  {profile?.fullName ?? 'Mon compte'}
                </p>
                {profile?.accountType && (
                  <StatusBadge
                    label={ACCOUNT_TYPE_LABELS[profile.accountType]}
                    tone="info"
                    showDot={false}
                  />
                )}
              </div>
              {profile?.phone && (
                <p className="text-sm text-ink-500">{formatCiPhone(profile.phone)}</p>
              )}
              <p className="text-xs font-semibold text-brand-500">
                {profile?.shopName ? `${profile.shopName} · ` : ''}
                {profile?.commune ?? 'Abidjan'}
              </p>
            </div>
          </div>

          <div className="pt-2">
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

        <Card padding="none" className="divide-y divide-surface-border overflow-hidden">
          {links.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className="flex items-center gap-4 px-5 py-4 transition-colors hover:bg-surface-muted"
              >
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-squircle bg-surface-muted text-ink-950">
                  <Icon className="h-5 w-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold text-ink-950">{item.label}</p>
                  <p className="text-xs text-ink-500">{item.subtitle}</p>
                </div>
                <ChevronRight className="h-4 w-4 text-ink-400" />
              </Link>
            );
          })}
        </Card>
      </div>
    </ClientWebShell>
  );
}

export default function ClientProfilePage() {
  return (
    <ClientAuthGate requireAuth redirectTo="/connexion?next=/profil">
      <ClientProfileContent />
    </ClientAuthGate>
  );
}
