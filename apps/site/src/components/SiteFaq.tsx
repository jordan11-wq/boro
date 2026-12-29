'use client';

import { DEFAULT_PRICING, formatFcfa } from '@boro/core';
import { ChevronDown } from 'lucide-react';
import { useState } from 'react';

const FAQ_ITEMS = [
  {
    q: 'Comment est calculé le prix d’une livraison FastLivrô ?',
    a: `Le prix est fixe et affiché avant de valider : dès ${formatFcfa(DEFAULT_PRICING.moto.baseFcfa)} en moto (${DEFAULT_PRICING.moto.includedKm} km inclus), puis ${formatFcfa(DEFAULT_PRICING.moto.perKmFcfa)} par km supplémentaire arrondi à la centaine supérieure. Aucune négociation au téléphone.`,
  },
  {
    q: 'Quels moyens de paiement sont acceptés à Abidjan ?',
    a: 'Wave, Orange Money, MTN MoMo, Moov Money, espèces (au départ ou à la livraison) et portefeuille prépayé FastLivrô.',
  },
  {
    q: 'Comment fonctionne l’encaissement à la livraison (COD) pour les vendeurs ?',
    a: 'Vous indiquez le montant de votre article à encaisser. Le livreur FastLivrô récupère l’argent auprès de votre client à la remise du colis et le reversement est déclenché sous 24 h sur votre Wave ou Orange Money.',
  },
  {
    q: 'Comment être sûr que le colis est bien remis à la bonne personne ?',
    a: 'Le destinataire reçoit un code secret à 4 chiffres par SMS. Le livreur doit saisir ce code dans l’application + prendre une photo de preuve pour clôturer la livraison.',
  },
  {
    q: 'Quelles communes d’Abidjan sont couvertes ?',
    a: 'Toutes les communes du District et du Grand Abidjan : Abobo, Adjamé, Alépé, Anyama, Attécoubé, Azaguié, Bingerville, Bonoua, Brofodoumé, Cocody, Dabou, Grand-Bassam, Jacqueville, Koumassi, Marcory, N’Dotré, Plateau, Port-Bouët, Songon, Treichville et Yopougon.',
  },
] as const;

export function SiteFaq() {
  const [openIndex, setOpenIndex] = useState<number>(0);

  return (
    <div className="space-y-3">
      {FAQ_ITEMS.map((item, idx) => {
        const isOpen = openIndex === idx;
        return (
          <div
            key={item.q}
            className={`overflow-hidden rounded-2xl border bg-white transition-all ${
              isOpen ? 'border-brand-300 shadow-card' : 'border-ink-200 hover:border-ink-300'
            }`}
          >
            <button
              type="button"
              aria-expanded={isOpen}
              onClick={() => setOpenIndex(isOpen ? -1 : idx)}
              className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left"
            >
              <span className="text-base font-extrabold text-ink-950">{item.q}</span>
              <ChevronDown
                className={`h-5 w-5 shrink-0 text-brand-500 transition-transform duration-200 ${
                  isOpen ? 'rotate-180' : ''
                }`}
              />
            </button>
            {isOpen && (
              <div className="border-t border-ink-100 px-5 py-4 text-sm leading-relaxed text-ink-600">
                {item.a}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
