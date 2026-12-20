'use client';

import { BigButton, Card, PhotoCapture } from '@boro/ui';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense, useState, type FormEvent } from 'react';

import { ClientAuthGate, useClientSession } from '@/components/ClientAuthGate';
import { ClientWebShell } from '@/components/ClientChrome';
import { useClientData } from '@/providers/ClientProviders';

const REPORT_CATEGORIES = [
  'Colis endommagé',
  'Retard important',
  'Erreur de montant encaissé',
  'Comportement du livreur',
  'Autre problème',
] as const;

function ReportContent() {
  const searchParams = useSearchParams();
  const orderId = searchParams.get('id') ?? 'BR-240801';
  const data = useClientData();
  const queryClient = useQueryClient();
  const { data: session } = useClientSession();
  const clientId = session?.user.id ?? '';

  const [category, setCategory] = useState<string>(REPORT_CATEGORIES[0]);
  const [description, setDescription] = useState('');
  const [hasPhoto, setHasPhoto] = useState(false);
  const [createdTicketId, setCreatedTicketId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const reportMutation = useMutation({
    mutationFn: () =>
      data.orders.createReport({
        orderId,
        reporterId: clientId,
        category,
        description: description.trim(),
        hasPhoto,
      }),
    onSuccess: (report) => {
      void queryClient.invalidateQueries({ queryKey: ['admin-reports'] });
      setCreatedTicketId(report.id);
    },
    onError: (err) => {
      setError(err instanceof Error ? err.message : 'Impossible de créer le signalement.');
    },
  });

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (description.trim().length < 5) {
      setError('Veuillez décrire le souci en au moins 5 caractères.');
      return;
    }
    reportMutation.mutate();
  };

  return (
    <ClientWebShell
      active="historique"
      pageTitle="Signaler un problème"
      pageSubtitle={`Course #${orderId} · Réponse de notre équipe support d'Abidjan sous 24 h.`}
      backHref={`/course/fin?id=${orderId}`}
    >
      {createdTicketId ? (
        <Card variant="elevated" padding="lg" className="max-w-xl space-y-4">
          <h2 className="text-xl font-extrabold text-ink-950">
            Signalement #{createdTicketId} transmis
          </h2>
          <p className="text-sm text-ink-700">
            Notre équipe support d&apos;Abidjan a reçu votre dossier pour la course #{orderId} (
            {category}). Nous revenons vers vous sous 24 h.
          </p>
          <Link href="/historique" className="block max-w-xs">
            <BigButton variant="primary">Retour à mes courses</BigButton>
          </Link>
        </Card>
      ) : (
        <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Card padding="lg" className="space-y-4">
            <p className="text-sm font-extrabold text-ink-950">Quel est le souci rencontré ?</p>
            <div className="flex flex-wrap gap-2">
              {REPORT_CATEGORIES.map((cat) => {
                const selected = cat === category;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    className={
                      selected
                        ? 'rounded-pill bg-ink-950 px-4 py-2 text-sm font-semibold text-white'
                        : 'rounded-pill border border-surface-border bg-surface-muted px-4 py-2 text-sm font-medium text-ink-700 hover:bg-ink-100'
                    }
                  >
                    {cat}
                  </button>
                );
              })}
            </div>

            <div className="space-y-2 pt-2">
              <label htmlFor="report-desc" className="block text-sm font-extrabold text-ink-950">
                Expliquez-nous la situation
              </label>
              <textarea
                id="report-desc"
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Décrivez précisément ce qui s'est passé…"
                className="w-full rounded-2xl border border-surface-border bg-surface p-3.5 text-sm text-ink-950 focus:border-brand-500 focus:outline-none"
              />
            </div>

            {error && (
              <p
                role="alert"
                className="rounded-xl bg-status-danger-bg px-3.5 py-2.5 text-xs font-semibold text-status-danger-fg"
              >
                {error}
              </p>
            )}
          </Card>

          <div className="space-y-4">
            <PhotoCapture
              label="Ajouter une photo (preuve)"
              hint="Facultatif mais très utile au support"
              captured={hasPhoto}
              onCapture={() => setHasPhoto((v) => !v)}
            />
            <BigButton type="submit" variant="danger" loading={reportMutation.isPending}>
              Envoyer le signalement
            </BigButton>
          </div>
        </form>
      )}
    </ClientWebShell>
  );
}

export default function ClientReportPage() {
  return (
    <ClientAuthGate requireAuth redirectTo="/connexion?next=/historique">
      <Suspense fallback={<div className="p-6 text-center text-sm text-ink-500">Chargement…</div>}>
        <ReportContent />
      </Suspense>
    </ClientAuthGate>
  );
}
