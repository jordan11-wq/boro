'use client';

import {
  DEFAULT_PRICING,
  VEHICLE_META,
  formatFcfa,
  type FixedPriceVehicleType,
} from '@boro/core';
import type { BoroSupabaseDataClient } from '@boro/core/data';
import { Button, Card, StatusBadge } from '@boro/ui';
import { CheckCircle2, RotateCcw, Save } from 'lucide-react';
import { useEffect, useState } from 'react';

import { AdminShell } from '@/components/AdminShell';
import { useAdminData } from '@/providers/AdminProviders';

const FIXED_VEHICLES: readonly FixedPriceVehicleType[] = ['moto', 'tricycle', 'voiture', 'bachee'];

interface EditableRule {
  baseFcfa: number;
  includedKm: number;
  perKmFcfa: number;
  extraStopFcfa: number;
  commissionPct: number;
  nightMultiplier: number;
  active: boolean;
}

type EditableRules = Record<FixedPriceVehicleType, EditableRule>;

function cloneDefaultRules(): EditableRules {
  return {
    moto: { ...DEFAULT_PRICING.moto },
    tricycle: { ...DEFAULT_PRICING.tricycle },
    voiture: { ...DEFAULT_PRICING.voiture },
    bachee: { ...DEFAULT_PRICING.bachee },
  };
}

export default function AdminPricingPage() {
  const data = useAdminData();
  const [rules, setRules] = useState<EditableRules>(cloneDefaultRules);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    const sb = (data as Partial<BoroSupabaseDataClient>).supabase;
    if (!sb) return;
    let active = true;
    void sb
      .from('pricing')
      .select('*')
      .then(({ data: rows }) => {
        if (!active || !rows?.length) return;
        setRules((prev) => {
          const next = { ...prev };
          for (const row of rows) {
            const vt = row.vehicle_type as FixedPriceVehicleType;
            if (vt in next) {
              next[vt] = {
                ...next[vt],
                baseFcfa: Number(row.base_fcfa),
                includedKm: Number(row.included_km),
                perKmFcfa: Number(row.per_km_fcfa),
                extraStopFcfa: Number(row.extra_stop_fcfa),
                commissionPct: Number(row.commission_pct),
                nightMultiplier: Number(row.night_multiplier),
                active: Boolean(row.active),
              };
            }
          }
          return next;
        });
      });
    return () => {
      active = false;
    };
  }, [data]);

  const updateField = <K extends keyof EditableRule>(
    vt: FixedPriceVehicleType,
    field: K,
    value: EditableRule[K],
  ) => {
    setFeedback(null);
    setRules((prev) => ({
      ...prev,
      [vt]: { ...prev[vt], [field]: value },
    }));
  };

  const handleSave = async () => {
    setSaving(true);
    setFeedback(null);
    try {
      const sb = (data as Partial<BoroSupabaseDataClient>).supabase;
      if (sb) {
        for (const vt of FIXED_VEHICLES) {
          const r = rules[vt];
          const { error } = await sb
            .from('pricing')
            .update({
              base_fcfa: Math.max(0, Math.round(r.baseFcfa)),
              included_km: Math.max(1, Math.round(r.includedKm)),
              per_km_fcfa: Math.max(0, Math.round(r.perKmFcfa)),
              extra_stop_fcfa: Math.max(0, Math.round(r.extraStopFcfa)),
              commission_pct: Math.min(50, Math.max(0, Math.round(r.commissionPct))),
              night_multiplier: Math.max(1, Number(r.nightMultiplier)),
              active: r.active,
            })
            .eq('vehicle_type', vt);
          if (error) throw new Error(error.message);
        }
      }
      setFeedback({ kind: 'ok', text: 'Grille tarifaire enregistrée et active côté serveur.' });
    } catch (err) {
      setFeedback({
        kind: 'err',
        text: err instanceof Error ? err.message : 'Erreur lors de la sauvegarde des tarifs.',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminShell
      active="tarifs"
      title="Grille tarifaire"
      breadcrumb="Super-admin · Vérité serveur"
      headerAction={
        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            size="md"
            leftIcon={<RotateCcw className="h-4 w-4" />}
            onClick={() => {
              setRules(cloneDefaultRules());
              setFeedback(null);
            }}
          >
            Réinitialiser
          </Button>
          <Button
            variant="dark"
            size="md"
            disabled={saving}
            leftIcon={<Save className="h-4 w-4" />}
            onClick={() => void handleSave()}
          >
            {saving ? 'Enregistrement…' : 'Enregistrer les tarifs'}
          </Button>
        </div>
      }
    >
      {feedback && (
        <div
          role="status"
          className={
            feedback.kind === 'ok'
              ? 'mb-4 flex items-center gap-2 rounded-2xl border border-status-success-fg/20 bg-status-success-bg px-4 py-3 text-sm font-bold text-status-success-fg'
              : 'mb-4 rounded-2xl border border-status-danger-fg/20 bg-status-danger-bg px-4 py-3 text-sm font-bold text-status-danger-fg'
          }
        >
          {feedback.kind === 'ok' && <CheckCircle2 className="h-4 w-4 shrink-0" />}
          <span>{feedback.text}</span>
        </div>
      )}

      <Card padding="lg">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] text-left text-sm">
            <thead>
              <tr className="border-b border-surface-border text-xs font-semibold text-ink-500">
                <th className="pb-3">Véhicule</th>
                <th className="pb-3">Forfait base (FCFA)</th>
                <th className="pb-3">Km inclus</th>
                <th className="pb-3">Par km sup. (FCFA)</th>
                <th className="pb-3">Arrêt sup. (FCFA)</th>
                <th className="pb-3">Commission (%)</th>
                <th className="pb-3">Nuit (≥ 21 h)</th>
                <th className="pb-3">État</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-border">
              {FIXED_VEHICLES.map((vt) => {
                const rule = rules[vt];
                const meta = VEHICLE_META[vt];
                return (
                  <tr key={vt}>
                    <td className="py-4 pr-3">
                      <p className="font-extrabold text-ink-950">{meta.label}</p>
                      <p className="text-xs text-ink-500">{meta.usage}</p>
                    </td>
                    <td className="py-4 pr-2">
                      <input
                        type="number"
                        min={500}
                        step={100}
                        aria-label={`Forfait ${meta.label}`}
                        value={rule.baseFcfa}
                        onChange={(e) => updateField(vt, 'baseFcfa', Number(e.target.value || 0))}
                        className="w-28 rounded-xl border border-surface-border bg-surface-muted px-3 py-1.5 font-mono text-sm font-bold text-ink-950 focus:border-brand-500 focus:bg-white focus:outline-none"
                      />
                    </td>
                    <td className="py-4 pr-2">
                      <input
                        type="number"
                        min={1}
                        max={20}
                        aria-label={`Km inclus ${meta.label}`}
                        value={rule.includedKm}
                        onChange={(e) => updateField(vt, 'includedKm', Number(e.target.value || 1))}
                        className="w-20 rounded-xl border border-surface-border bg-surface-muted px-3 py-1.5 font-mono text-sm font-bold text-ink-950 focus:border-brand-500 focus:bg-white focus:outline-none"
                      />
                    </td>
                    <td className="py-4 pr-2">
                      <input
                        type="number"
                        min={0}
                        step={50}
                        aria-label={`Prix km ${meta.label}`}
                        value={rule.perKmFcfa}
                        onChange={(e) => updateField(vt, 'perKmFcfa', Number(e.target.value || 0))}
                        className="w-24 rounded-xl border border-surface-border bg-surface-muted px-3 py-1.5 font-mono text-sm font-semibold text-ink-950 focus:border-brand-500 focus:bg-white focus:outline-none"
                      />
                    </td>
                    <td className="py-4 pr-2">
                      <input
                        type="number"
                        min={0}
                        step={100}
                        aria-label={`Arrêt sup ${meta.label}`}
                        value={rule.extraStopFcfa}
                        onChange={(e) =>
                          updateField(vt, 'extraStopFcfa', Number(e.target.value || 0))
                        }
                        className="w-24 rounded-xl border border-surface-border bg-surface-muted px-3 py-1.5 font-mono text-sm font-semibold text-ink-950 focus:border-brand-500 focus:bg-white focus:outline-none"
                      />
                    </td>
                    <td className="py-4 pr-2">
                      <input
                        type="number"
                        min={0}
                        max={50}
                        aria-label={`Commission ${meta.label}`}
                        value={rule.commissionPct}
                        onChange={(e) =>
                          updateField(vt, 'commissionPct', Number(e.target.value || 0))
                        }
                        className="w-20 rounded-xl border border-surface-border bg-surface-muted px-3 py-1.5 font-mono text-sm font-bold text-ink-950 focus:border-brand-500 focus:bg-white focus:outline-none"
                      />
                    </td>
                    <td className="py-4 pr-2">
                      <input
                        type="number"
                        min={1}
                        max={2}
                        step={0.05}
                        aria-label={`Nuit ${meta.label}`}
                        value={rule.nightMultiplier}
                        onChange={(e) =>
                          updateField(vt, 'nightMultiplier', Number(e.target.value || 1))
                        }
                        className="w-20 rounded-xl border border-surface-border bg-surface-muted px-3 py-1.5 font-mono text-sm font-semibold text-ink-950 focus:border-brand-500 focus:bg-white focus:outline-none"
                      />
                    </td>
                    <td className="py-4">
                      <button
                        type="button"
                        onClick={() => updateField(vt, 'active', !rule.active)}
                        className="cursor-pointer transition-transform hover:scale-[1.03]"
                      >
                        <StatusBadge
                          label={rule.active ? 'Actif' : 'Inactif'}
                          tone={rule.active ? 'success' : 'info'}
                        />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="mt-4 text-xs text-ink-500">
          Exemple Moto : {formatFcfa(rules.moto.baseFcfa)} ({rules.moto.includedKm} km inclus) +{' '}
          {formatFcfa(rules.moto.perKmFcfa)}/km sup. · Cliquez sur le badge d’état pour activer ou
          désactiver un véhicule.
        </p>
      </Card>
    </AdminShell>
  );
}
