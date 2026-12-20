'use client';

import { LOADING_HELP_FCFA, formatFcfa } from '@boro/core';
import { BigButton, Card, PhotoCapture } from '@boro/ui';
import { Clock, Package } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

import { ClientAuthGate } from '@/components/ClientAuthGate';
import { ClientWebShell } from '@/components/ClientChrome';
import { useOrderDraftStore } from '@/stores/useOrderDraftStore';

const CATEGORIES = ['Vêtements', 'Documents', 'Électronique', 'Alimentaire sec', 'Autre'];

export default function ClientDetailsPage() {
  const router = useRouter();
  const {
    category,
    loadingHelp,
    roundTrip,
    codAmountFcfa,
    note,
    setCategory,
    toggleLoadingHelp,
    toggleRoundTrip,
    setCodAmountFcfa,
    setNote,
  } = useOrderDraftStore();
  const [photoCaptured, setPhotoCaptured] = useState(false);

  return (
    <ClientAuthGate requireAuth redirectTo="/inscription?next=/details">
      <ClientWebShell
        active="accueil"
        pageTitle="Détails du colis"
        pageSubtitle="Précisez la nature du colis, les options et un éventuel encaissement à la livraison."
        backHref="/vehicule"
      >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="space-y-4">
          <Card padding="lg" className="space-y-3">
            <p className="text-sm font-extrabold text-ink-950">Quand livrer ?</p>
            <div className="grid grid-cols-2 gap-3">
              <div className="flex items-center gap-2 rounded-2xl bg-ink-950 px-4 py-3.5 text-sm font-bold text-white">
                <Clock className="h-4 w-4 text-brand-400" />
                <span>Maintenant</span>
              </div>
              <div className="flex items-center justify-between rounded-2xl border border-surface-border bg-surface-muted px-4 py-3.5 text-sm font-medium text-ink-400">
                <span>Programmé</span>
                <span className="text-[11px] font-bold">Bientôt</span>
              </div>
            </div>
          </Card>

          <Card padding="lg" className="space-y-3">
            <p className="flex items-center gap-2 text-sm font-extrabold text-ink-950">
              <Package className="h-4 w-4 text-brand-500" />
              <span>Catégorie du colis</span>
            </p>
            <div className="flex flex-wrap gap-2">
              {CATEGORIES.map((cat) => {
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
          </Card>

          <PhotoCapture
            label="Photo du colis (facultatif)"
            hint="Aide le livreur à vérifier le volume avant le départ"
            captured={photoCaptured}
            onCapture={() => setPhotoCaptured((v) => !v)}
          />
        </div>

        <div className="space-y-4">
          <Card padding="lg" className="space-y-3">
            <p className="text-sm font-extrabold text-ink-950">Options supplémentaires</p>
            <label className="flex cursor-pointer items-center justify-between rounded-2xl bg-surface-muted px-4 py-3.5 text-sm">
              <span className="font-semibold text-ink-950">Aide au chargement</span>
              <span className="flex items-center gap-2 font-bold text-ink-700 tabular-nums">
                +{formatFcfa(LOADING_HELP_FCFA)}
                <input
                  type="checkbox"
                  checked={loadingHelp}
                  onChange={toggleLoadingHelp}
                  className="h-5 w-5 accent-brand-500"
                />
              </span>
            </label>
            <label className="flex cursor-pointer items-center justify-between rounded-2xl bg-surface-muted px-4 py-3.5 text-sm">
              <span className="font-semibold text-ink-950">Aller-retour (+60 %)</span>
              <input
                type="checkbox"
                checked={roundTrip}
                onChange={toggleRoundTrip}
                className="h-5 w-5 accent-brand-500"
              />
            </label>
          </Card>

          <Card padding="lg" className="space-y-3">
            <label htmlFor="cod-amount" className="block text-sm font-extrabold text-ink-950">
              Encaissement à la livraison (facultatif · boutiques)
            </label>
            <p className="text-xs text-ink-500">
              Laissez vide pour un envoi classique. À remplir uniquement si le livreur doit
              encaisser le prix d&apos;un article vendu.
            </p>
            <input
              id="cod-amount"
              type="number"
              inputMode="numeric"
              min={0}
              step={500}
              value={codAmountFcfa || ''}
              onChange={(e) => setCodAmountFcfa(Number(e.target.value || 0))}
              placeholder="0 FCFA"
              className="min-h-[52px] w-full rounded-2xl border border-surface-border bg-surface px-4 text-base text-ink-950 tabular-nums focus:border-brand-500 focus:outline-none"
            />
            <label htmlFor="driver-note" className="block pt-1 text-sm font-extrabold text-ink-950">
              Note au livreur
            </label>
            <textarea
              id="driver-note"
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Ex. Appeler en arrivant au portail, colis fragile"
              className="w-full rounded-2xl border border-surface-border bg-surface p-3.5 text-sm text-ink-950 focus:border-brand-500 focus:outline-none"
            />
          </Card>

          <BigButton variant="primary" onClick={() => router.push('/recapitulatif')}>
            Voir le récapitulatif
          </BigButton>
        </div>
      </div>
      </ClientWebShell>
    </ClientAuthGate>
  );
}
