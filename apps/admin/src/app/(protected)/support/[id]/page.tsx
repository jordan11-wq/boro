'use client';

import { formatFcfa } from '@boro/core';
import { BigButton, Button, Card, MapView, StatusBadge } from '@boro/ui';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useState } from 'react';

import { AdminShell } from '@/components/AdminShell';
import { useAdminData } from '@/providers/AdminProviders';

export default function AdminSupportDetailPage() {
  const params = useParams<{ id?: string | string[] }>();
  const reportId = Array.isArray(params?.id) ? (params.id[0] ?? '') : (params?.id ?? '');
  const data = useAdminData();
  const queryClient = useQueryClient();

  const [refundAmount, setRefundAmount] = useState(1000);
  const [resolutionText, setResolutionText] = useState(
    'Geste commercial validé après vérification de la trace GPS et des photos.',
  );
  const [feedback, setFeedback] = useState<string | null>(null);

  const { data: report, isLoading } = useQuery({
    queryKey: ['admin-report', reportId],
    queryFn: () => data.admin.getReport(reportId),
  });

  const resolveMutation = useMutation({
    mutationFn: ({ refundFcfa, note }: { refundFcfa: number; note: string }) =>
      data.admin.resolveReport(reportId, note, refundFcfa),
    onSuccess: (updated) => {
      void queryClient.invalidateQueries({ queryKey: ['admin-report', reportId] });
      void queryClient.invalidateQueries({ queryKey: ['admin-reports'] });
      setFeedback(
        updated.refundFcfa > 0
          ? `Litige clôturé avec remboursement de ${formatFcfa(updated.refundFcfa)} sur le portefeuille client.`
          : 'Litige clôturé sans remboursement.',
      );
    },
  });

  if (isLoading || !report) {
    return (
      <AdminShell active="support" breadcrumb="Support → Dossier litige" title={`Ticket #${reportId}`}>
        <Card padding="lg">
          <p className="text-sm text-ink-500">
            {isLoading ? 'Chargement du dossier litige…' : 'Ticket introuvable.'}
          </p>
        </Card>
      </AdminShell>
    );
  }

  return (
    <AdminShell
      active="support"
      breadcrumb="Support → Dossier litige"
      title={`Ticket #${report.id}`}
      headerAction={
        <Link href="/support">
          <Button variant="secondary">← Retour support</Button>
        </Link>
      }
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[400px_1fr]">
        <Card padding="lg" className="space-y-4">
          <StatusBadge
            label={report.status === 'resolu' ? 'Résolu' : 'En instruction'}
            tone={report.status === 'resolu' ? 'success' : 'danger'}
          />
          <h2 className="text-lg font-extrabold text-ink-950">
            {report.category} · #{report.orderRef}
          </h2>
          <p className="text-xs font-semibold text-ink-500">Déclarant : {report.reporterName}</p>
          <p className="text-sm text-ink-700">{report.description}</p>

          {report.status === 'resolu' ? (
            <div className="rounded-2xl bg-status-success-bg p-4 text-xs text-status-success-fg space-y-1">
              <p className="font-bold">Résolution enregistrée</p>
              <p>{report.resolution}</p>
              {report.refundFcfa > 0 && (
                <p className="font-bold">Remboursement : {formatFcfa(report.refundFcfa)}</p>
              )}
            </div>
          ) : (
            <div className="space-y-3 border-t border-surface-border pt-3">
              <div className="space-y-1.5">
                <label htmlFor="refund-fcfa" className="block text-xs font-bold text-ink-700">
                  Montant du remboursement (FCFA)
                </label>
                <input
                  id="refund-fcfa"
                  type="number"
                  min={0}
                  step={500}
                  value={refundAmount}
                  onChange={(e) => setRefundAmount(Number(e.target.value || 0))}
                  className="min-h-[44px] w-full rounded-xl border border-surface-border px-3 text-sm tabular-nums"
                />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="resolution-note" className="block text-xs font-bold text-ink-700">
                  Décision support
                </label>
                <textarea
                  id="resolution-note"
                  rows={2}
                  value={resolutionText}
                  onChange={(e) => setResolutionText(e.target.value)}
                  className="w-full rounded-xl border border-surface-border p-3 text-xs"
                />
              </div>

              <BigButton
                variant="primary"
                loading={resolveMutation.isPending}
                onClick={() =>
                  resolveMutation.mutate({ refundFcfa: refundAmount, note: resolutionText })
                }
              >
                Rembourser {formatFcfa(refundAmount)} sur portefeuille
              </BigButton>
              <BigButton
                variant="secondary"
                loading={resolveMutation.isPending}
                onClick={() => resolveMutation.mutate({ refundFcfa: 0, note: resolutionText })}
              >
                Clôturer sans remboursement
              </BigButton>
            </div>
          )}

          {feedback && (
            <p className="rounded-xl bg-brand-50 px-3.5 py-2.5 text-xs font-bold text-brand-700">
              {feedback}
            </p>
          )}
        </Card>

        <MapView
          heightClassName="min-h-[380px]"
          pickupLabel="Ramassage"
          dropoffLabel="Point d'attente GPS"
        />
      </div>
    </AdminShell>
  );
}
