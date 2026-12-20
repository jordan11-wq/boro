import { DEFAULT_PRICING, VEHICLE_META, formatFcfa, type FixedPriceVehicleType } from '@boro/core';
import { Button, Card, StatusBadge } from '@boro/ui';

import { AdminShell } from '@/components/AdminShell';

const FIXED_VEHICLES: readonly FixedPriceVehicleType[] = ['moto', 'tricycle', 'voiture', 'bachee'];

export default function AdminPricingPage() {
  return (
    <AdminShell
      active="tarifs"
      title="Grille tarifaire"
      breadcrumb="Super-admin · Vérité serveur"
      headerAction={<Button variant="dark">Enregistrer les tarifs</Button>}
    >
      <Card padding="lg">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[740px] text-left text-sm">
            <thead>
              <tr className="border-b border-surface-border text-xs font-semibold text-ink-500">
                <th className="pb-3">Véhicule</th>
                <th className="pb-3">Forfait (3 km)</th>
                <th className="pb-3">Par km sup.</th>
                <th className="pb-3">Arrêt sup.</th>
                <th className="pb-3">Commission</th>
                <th className="pb-3">Nuit (≥ 21 h)</th>
                <th className="pb-3">État</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-border">
              {FIXED_VEHICLES.map((vt) => {
                const rule = DEFAULT_PRICING[vt];
                const meta = VEHICLE_META[vt];
                return (
                  <tr key={vt}>
                    <td className="py-4">
                      <p className="font-extrabold text-ink-950">{meta.label}</p>
                      <p className="text-xs text-ink-500">{meta.usage}</p>
                    </td>
                    <td className="py-4 font-bold tabular-nums">{formatFcfa(rule.baseFcfa)}</td>
                    <td className="py-4 font-semibold tabular-nums">{formatFcfa(rule.perKmFcfa)}</td>
                    <td className="py-4 font-semibold tabular-nums">{formatFcfa(rule.extraStopFcfa)}</td>
                    <td className="py-4 font-bold tabular-nums">{rule.commissionPct} %</td>
                    <td className="py-4 font-semibold tabular-nums">× {rule.nightMultiplier}</td>
                    <td className="py-4">
                      <StatusBadge
                        label={rule.active ? 'Actif MVP' : 'Inactif · V2'}
                        tone={rule.active ? 'success' : 'info'}
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
    </AdminShell>
  );
}
