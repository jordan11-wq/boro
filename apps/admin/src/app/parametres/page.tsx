import { STAFF_PERMISSIONS, STAFF_PERMISSION_LABELS } from '@boro/core';
import { Button, Card, StatusBadge } from '@boro/ui';

import { AdminShell } from '@/components/AdminShell';

const SETTINGS = [
  { key: 'Vague 1 dispatch', value: '3 livreurs · 3 km · 20 s' },
  { key: 'Vague 2 dispatch', value: '5 livreurs · 6 km · 20 s' },
  { key: 'Vague 3 dispatch', value: '8 livreurs · 10 km · renouvelée' },
  { key: 'Alerte dispatch manuel', value: '5 minutes sans acceptation' },
  { key: 'Solde minimum espèces', value: '2 000 FCFA' },
  { key: 'Annulation gratuite', value: '< 2 minutes après création' },
  { key: 'Frais d’annulation', value: '500 FCFA (versés au livreur)' },
  { key: 'Plafond encaissement livreur', value: '50 000 FCFA' },
];

export default function AdminSettingsPage() {
  return (
    <AdminShell
      active="parametres"
      title="Paramètres système"
      breadcrumb="Super-admin · app_settings"
      headerAction={<Button variant="dark">Sauvegarder</Button>}
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card padding="lg" className="space-y-4">
          <h2 className="text-base font-extrabold text-ink-950">Règles opérationnelles</h2>
          <div className="divide-y divide-surface-border">
            {SETTINGS.map((item) => (
              <div key={item.key} className="flex items-center justify-between gap-4 py-3 text-sm">
                <span className="font-medium text-ink-500">{item.key}</span>
                <span className="font-bold text-ink-950 text-right">{item.value}</span>
              </div>
            ))}
          </div>
        </Card>

        <Card padding="lg" className="space-y-4">
          <h2 className="text-base font-extrabold text-ink-950">Rôles de l&apos;équipe admin</h2>
          <div className="space-y-3">
            {STAFF_PERMISSIONS.map((perm) => (
              <div
                key={perm}
                className="flex items-center justify-between rounded-2xl bg-surface-muted px-4 py-3"
              >
                <span className="text-sm font-bold text-ink-950">
                  {STAFF_PERMISSION_LABELS[perm]}
                </span>
                <StatusBadge label={perm} tone="info" showDot={false} />
              </div>
            ))}
          </div>
        </Card>
      </div>
    </AdminShell>
  );
}
