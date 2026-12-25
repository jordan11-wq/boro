'use client';

import { STAFF_PERMISSIONS, STAFF_PERMISSION_LABELS } from '@boro/core';
import type { BoroSupabaseDataClient } from '@boro/core/data';
import { Button, Card, StatusBadge } from '@boro/ui';
import { CheckCircle2, Save } from 'lucide-react';
import { useEffect, useState } from 'react';

import { AdminShell } from '@/components/AdminShell';
import { useAdminData } from '@/providers/AdminProviders';

interface OperationalSettings {
  wave1RadiusKm: number;
  wave1Drivers: number;
  wave2RadiusKm: number;
  wave3RadiusKm: number;
  manualAlertMinutes: number;
  minCashBalanceFcfa: number;
  freeCancelMinutes: number;
  cancelFeeFcfa: number;
  codDriverCapFcfa: number;
}

const DEFAULT_SETTINGS: OperationalSettings = {
  wave1RadiusKm: 3,
  wave1Drivers: 3,
  wave2RadiusKm: 6,
  wave3RadiusKm: 10,
  manualAlertMinutes: 5,
  minCashBalanceFcfa: 2000,
  freeCancelMinutes: 2,
  cancelFeeFcfa: 500,
  codDriverCapFcfa: 50000,
};

export default function AdminSettingsPage() {
  const data = useAdminData();
  const [settings, setSettings] = useState<OperationalSettings>(DEFAULT_SETTINGS);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    const sb = (data as Partial<BoroSupabaseDataClient>).supabase;
    if (!sb) return;
    let active = true;
    void sb
      .from('app_settings')
      .select('key, value')
      .then(({ data: rows }) => {
        if (!active || !rows?.length) return;
        const map = Object.fromEntries(rows.map((r) => [r.key, r.value]));
        setSettings((prev) => ({
          ...prev,
          manualAlertMinutes: Number(map.manual_alert_minutes ?? prev.manualAlertMinutes),
          minCashBalanceFcfa: Number(map.min_cash_balance_fcfa ?? prev.minCashBalanceFcfa),
          freeCancelMinutes: Number(map.free_cancel_minutes ?? prev.freeCancelMinutes),
          cancelFeeFcfa: Number(map.cancel_fee_fcfa ?? prev.cancelFeeFcfa),
          codDriverCapFcfa: Number(map.cod_driver_cap_fcfa ?? prev.codDriverCapFcfa),
        }));
      });
    return () => {
      active = false;
    };
  }, [data]);

  const setNum = (field: keyof OperationalSettings, raw: string) => {
    setFeedback(null);
    setSettings((prev) => ({ ...prev, [field]: Number(raw || 0) }));
  };

  const handleSave = async () => {
    setSaving(true);
    setFeedback(null);
    try {
      const sb = (data as Partial<BoroSupabaseDataClient>).supabase;
      if (sb) {
        const entries = [
          { key: 'manual_alert_minutes', value: settings.manualAlertMinutes },
          { key: 'min_cash_balance_fcfa', value: settings.minCashBalanceFcfa },
          { key: 'free_cancel_minutes', value: settings.freeCancelMinutes },
          { key: 'cancel_fee_fcfa', value: settings.cancelFeeFcfa },
          { key: 'cod_driver_cap_fcfa', value: settings.codDriverCapFcfa },
        ];
        for (const item of entries) {
          const { error } = await sb
            .from('app_settings')
            .upsert({ key: item.key, value: item.value }, { onConflict: 'key' });
          if (error) throw new Error(error.message);
        }
      }
      setFeedback({ kind: 'ok', text: 'Paramètres opérationnels sauvegardés avec succès.' });
    } catch (err) {
      setFeedback({
        kind: 'err',
        text: err instanceof Error ? err.message : 'Erreur lors de la sauvegarde.',
      });
    } finally {
      setSaving(false);
    }
  };

  const rows: Array<{
    field: keyof OperationalSettings;
    label: string;
    unit: string;
    step?: number;
  }> = [
    { field: 'wave1Drivers', label: 'Vague 1 — nombre de livreurs', unit: 'livreurs' },
    { field: 'wave1RadiusKm', label: 'Vague 1 — rayon de recherche', unit: 'km' },
    { field: 'wave2RadiusKm', label: 'Vague 2 — rayon élargi', unit: 'km' },
    { field: 'wave3RadiusKm', label: 'Vague 3 — rayon maximal', unit: 'km' },
    { field: 'manualAlertMinutes', label: 'Alerte dispatch manuel', unit: 'min' },
    { field: 'minCashBalanceFcfa', label: 'Solde minimum espèces livreur', unit: 'FCFA', step: 500 },
    { field: 'freeCancelMinutes', label: 'Annulation gratuite', unit: 'min' },
    { field: 'cancelFeeFcfa', label: 'Frais d’annulation (versés livreur)', unit: 'FCFA', step: 100 },
    { field: 'codDriverCapFcfa', label: 'Plafond encaissement livreur (COD)', unit: 'FCFA', step: 5000 },
  ];

  return (
    <AdminShell
      active="parametres"
      title="Paramètres système"
      breadcrumb="Super-admin · app_settings"
      headerAction={
        <Button
          variant="dark"
          size="md"
          disabled={saving}
          leftIcon={<Save className="h-4 w-4" />}
          onClick={() => void handleSave()}
        >
          {saving ? 'Sauvegarde…' : 'Sauvegarder'}
        </Button>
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

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card padding="lg" className="space-y-4">
          <h2 className="text-base font-extrabold text-ink-950">Règles opérationnelles</h2>
          <div className="divide-y divide-surface-border">
            {rows.map((item) => (
              <div key={item.field} className="flex items-center justify-between gap-4 py-3 text-sm">
                <label htmlFor={item.field} className="font-medium text-ink-600">
                  {item.label}
                </label>
                <div className="flex items-center gap-2">
                  <input
                    id={item.field}
                    type="number"
                    min={0}
                    step={item.step ?? 1}
                    value={settings[item.field]}
                    onChange={(e) => setNum(item.field, e.target.value)}
                    className="w-24 rounded-xl border border-surface-border bg-surface-muted px-3 py-1.5 text-right font-mono text-sm font-bold text-ink-950 focus:border-brand-500 focus:bg-white focus:outline-none"
                  />
                  <span className="w-14 text-xs font-semibold text-ink-400">{item.unit}</span>
                </div>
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
